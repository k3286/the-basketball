package jp.k3286.thebasketball

import android.Manifest
import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothServerSocket
import android.bluetooth.BluetoothSocket
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.UUID
import java.util.concurrent.Executors

/**
 * Bluetooth対戦の接続まわり（RFCOMM/SPP）。
 *
 * ホストはサーバーソケットで最大2台のゲストを受け付け、
 * ゲストはホストへ1本つなぎます。メッセージは1行1JSONで、
 * ゲームの判定はホスト側のJSが行います（ここは運ぶだけ）。
 * 権限が許可されなくても、1人プレイには影響しません。
 */
class BluetoothLink(
    private val activity: Activity,
    private val emit: (String, JSONObject) -> Unit
) {
    companion object {
        private val SERVICE_UUID: UUID =
            UUID.fromString("3f9a1c2e-7b4d-4e8a-9c1f-2d5e6a7b8c9d")
        private const val SERVICE_NAME = "TheBasketball"
        const val REQUEST_CODE = 4101
        private const val MAX_GUESTS = 2
    }

    private val adapter: BluetoothAdapter? by lazy {
        val manager =
            activity.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        manager?.adapter
    }
    // ソケットごとに並行して書く。単一スレッドだと1台の書き込み待ちで
    // 他のゲストへの送信まで止まり、全体が重く感じるため。
    private val io = Executors.newCachedThreadPool()
    @Volatile private var closed = true
    private var serverSocket: BluetoothServerSocket? = null
    // ゲストの席（番号がずれないよう、抜けても席は残す）
    private val guestSockets = mutableListOf<BluetoothSocket?>()
    private var hostSocket: BluetoothSocket? = null
    private var pendingAction: (() -> Unit)? = null
    private var receiver: BroadcastReceiver? = null

    // ---------- 権限 ----------
    private fun neededPermissions(): Array<String> =
        if (Build.VERSION.SDK_INT >= 31) arrayOf(
            Manifest.permission.BLUETOOTH_CONNECT,
            Manifest.permission.BLUETOOTH_SCAN,
            Manifest.permission.BLUETOOTH_ADVERTISE
        ) else arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)

    private fun withPermissions(action: () -> Unit) {
        val missing = neededPermissions().filter {
            activity.checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isEmpty()) {
            action()
        } else {
            pendingAction = action
            activity.requestPermissions(missing.toTypedArray(), REQUEST_CODE)
        }
    }

    fun onPermissionResult(granted: Boolean) {
        val action = pendingAction
        pendingAction = null
        if (granted) action?.invoke()
        else emitError("btPermNeeded")
    }

    private fun readyAdapter(): BluetoothAdapter? {
        val a = adapter
        if (a == null) {
            emitError("btUnavailableDevice")
            return null
        }
        if (!a.isEnabled) {
            emitError("btOff")
            try {
                activity.startActivity(Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE))
            } catch (e: Exception) { /* 設定画面を開けなくても致命的ではない */ }
            return null
        }
        return a
    }

    private fun deviceName(device: BluetoothDevice?): String =
        try { device?.name ?: "Rival" } catch (e: SecurityException) { "Rival" }

    private fun emitError(key: String) =
        emit("error", JSONObject().put("key", key))

    // ---------- ホスト（部屋を作る） ----------
    fun host() = withPermissions {
        val a = readyAdapter() ?: return@withPermissions
        closeInternal()
        closed = false
        // 参加する人が見つけられるよう、しばらく見つかりやすくする
        try {
            val intent = Intent(BluetoothAdapter.ACTION_REQUEST_DISCOVERABLE)
            intent.putExtra(BluetoothAdapter.EXTRA_DISCOVERABLE_DURATION, 180)
            activity.startActivity(intent)
        } catch (e: Exception) { /* 既にペアリング済みなら無くてもつながる */ }
        Thread {
            try {
                val server = a.listenUsingRfcommWithServiceRecord(SERVICE_NAME, SERVICE_UUID)
                serverSocket = server
                emit("status", JSONObject().put("key", "roomCreated"))
                while (!closed && synchronized(guestSockets) { guestSockets.count { it != null } } < MAX_GUESTS) {
                    val socket = server.accept()
                    val peer = synchronized(guestSockets) {
                        var p = guestSockets.indexOf(null)
                        if (p < 0) { guestSockets.add(socket); p = guestSockets.size - 1 }
                        else guestSockets[p] = socket
                        p
                    }
                    emit("peerJoined", JSONObject()
                        .put("name", deviceName(socket.remoteDevice))
                        .put("peer", peer)
                        .put("id", peer + 1))
                    startReader(socket, peer + 1) {
                        synchronized(guestSockets) {
                            if (guestSockets.getOrNull(peer) === socket) guestSockets[peer] = null
                        }
                        if (!closed) emit("peerLeft", JSONObject().put("peer", peer).put("id", peer + 1))
                    }
                }
            } catch (e: Exception) {
                if (!closed) emitError("roomCreateFailBt")
            }
        }.start()
    }

    // ---------- ゲスト（部屋に参加する） ----------
    fun scan() = withPermissions {
        val a = readyAdapter() ?: return@withPermissions
        closeInternal()
        closed = false
        // ペアリング済みの端末を先に出す（すぐ選べる）
        try {
            a.bondedDevices?.forEach { device ->
                emit("device", JSONObject()
                    .put("name", deviceName(device))
                    .put("address", device.address))
            }
        } catch (e: SecurityException) { /* 権限不足時は検索結果だけ */ }
        registerReceiver()
        try {
            if (a.isDiscovering) a.cancelDiscovery()
            a.startDiscovery()
        } catch (e: SecurityException) {
            emitError("scanFail")
        }
    }

    fun connect(address: String) = withPermissions {
        val a = readyAdapter() ?: return@withPermissions
        closeInternal()
        closed = false
        try { if (a.isDiscovering) a.cancelDiscovery() } catch (e: SecurityException) { }
        Thread {
            try {
                val device = a.getRemoteDevice(address)
                val socket = device.createRfcommSocketToServiceRecord(SERVICE_UUID)
                socket.connect()
                hostSocket = socket
                emit("connected", JSONObject())
                startReader(socket, 0) {
                    if (!closed) emit("disconnected", JSONObject())
                }
            } catch (e: Exception) {
                if (!closed) emitError("connectFailBt")
            }
        }.start()
    }

    private fun registerReceiver() {
        if (receiver != null) return
        val r = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                if (intent.action == BluetoothDevice.ACTION_FOUND) {
                    val device: BluetoothDevice? =
                        if (Build.VERSION.SDK_INT >= 33)
                            intent.getParcelableExtra(
                                BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java)
                        else
                            @Suppress("DEPRECATION")
                            intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE)
                    if (device != null) {
                        emit("device", JSONObject()
                            .put("name", deviceName(device))
                            .put("address", device.address))
                    }
                }
            }
        }
        receiver = r
        activity.registerReceiver(r, IntentFilter(BluetoothDevice.ACTION_FOUND))
    }

    // ---------- 送受信 ----------
    private fun startReader(socket: BluetoothSocket, from: Int, onClosed: () -> Unit) {
        Thread {
            try {
                val reader = BufferedReader(InputStreamReader(socket.inputStream, "UTF-8"))
                while (!closed) {
                    val line = reader.readLine() ?: break
                    emit("message", JSONObject().put("data", line).put("from", from))
                }
            } catch (e: Exception) {
                // 切断として扱う
            } finally {
                try { socket.close() } catch (e: Exception) { }
                onClosed()
            }
        }.start()
    }

    // 送信はソケットごとにFIFO。状態メッセージだけは未送信分を
    // 最新で上書きする（古い状態の滞留防止）。start等の単発が
    // 状態の後ろで飢餓状態にならないよう、順序は崩さない。
    private val sendQueues = mutableMapOf<BluetoothSocket, ArrayDeque<String>>()
    private val sendScheduled = mutableSetOf<BluetoothSocket>()

    private fun writeLine(socket: BluetoothSocket, line: String) {
        try {
            val out = socket.outputStream
            synchronized(out) {
                out.write((line + "\n").toByteArray(Charsets.UTF_8))
                out.flush()
            }
        } catch (e: Exception) {
            // 切断は読み取り側で検知する
        }
    }

    private fun writeTo(socket: BluetoothSocket, line: String) {
        synchronized(sendQueues) {
            val q = sendQueues.getOrPut(socket) { ArrayDeque() }
            // state/inputは最新だけ意味を持つ。未送信の古い分は捨てて
            // 滞留（遅れの蓄積）を防ぐ。action等の単発は順序どおり残す。
            if (line.contains("\"t\":\"state\"")) {
                q.removeAll { it.contains("\"t\":\"state\"") }
            } else if (line.contains("\"t\":\"input\"")) {
                q.removeAll { it.contains("\"t\":\"input\"") }
            }
            q.addLast(line)
            if (!sendScheduled.add(socket)) return
        }
        io.execute {
            while (true) {
                val next = synchronized(sendQueues) {
                    val q = sendQueues[socket]
                    val v = if (q.isNullOrEmpty()) null else q.removeFirst()
                    if (v == null) sendScheduled.remove(socket)
                    v
                } ?: break
                writeLine(socket, next)
            }
        }
    }

    private fun guestSnapshot(): List<BluetoothSocket> =
        synchronized(guestSockets) { guestSockets.filterNotNull() }

    /** ホストなら全ゲストへ、ゲストならホストへ送る */
    fun send(line: String) {
        val host = hostSocket
        if (host != null) writeTo(host, line)
        else guestSnapshot().forEach { writeTo(it, line) }
    }

    /** ホストが特定のゲスト（0始まり）だけに送る */
    fun sendTo(peer: Int, line: String) {
        val socket = synchronized(guestSockets) { guestSockets.getOrNull(peer) }
        socket?.let { writeTo(it, line) }
    }

    fun close() {
        closed = true
        closeInternal()
    }

    private fun closeInternal() {
        try { adapter?.cancelDiscovery() } catch (e: Exception) { }
        receiver?.let {
            try { activity.unregisterReceiver(it) } catch (e: Exception) { }
            receiver = null
        }
        try { serverSocket?.close() } catch (e: Exception) { }
        serverSocket = null
        synchronized(guestSockets) {
            guestSockets.filterNotNull().forEach {
                try { it.close() } catch (e: Exception) { }
            }
            guestSockets.clear()
        }
        synchronized(sendQueues) { sendQueues.clear(); sendScheduled.clear() }
        try { hostSocket?.close() } catch (e: Exception) { }
        hostSocket = null
    }
}
