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
    private val io = Executors.newSingleThreadExecutor()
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
        else emitError("Bluetoothの許可が必要です。許可しなくても1人プレイは遊べます。")
    }

    private fun readyAdapter(): BluetoothAdapter? {
        val a = adapter
        if (a == null) {
            emitError("この端末ではBluetoothを使えません。1人プレイはそのまま遊べます。")
            return null
        }
        if (!a.isEnabled) {
            emitError("Bluetoothがオフです。オンにしてから、もう一度試してください。")
            try {
                activity.startActivity(Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE))
            } catch (e: Exception) { /* 設定画面を開けなくても致命的ではない */ }
            return null
        }
        return a
    }

    private fun deviceName(device: BluetoothDevice?): String =
        try { device?.name ?: "相手" } catch (e: SecurityException) { "相手" }

    private fun emitError(message: String) =
        emit("error", JSONObject().put("message", message))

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
                emit("status", JSONObject().put(
                    "message",
                    "部屋を作りました。参加する人に、このスマホを選んでもらってください。"))
                while (!closed && guestSockets.count { it != null } < MAX_GUESTS) {
                    val socket = server.accept()
                    var peer = guestSockets.indexOf(null)
                    if (peer < 0) { guestSockets.add(socket); peer = guestSockets.size - 1 }
                    else guestSockets[peer] = socket
                    emit("peerJoined", JSONObject()
                        .put("name", deviceName(socket.remoteDevice))
                        .put("peer", peer))
                    startReader(socket, peer + 1) {
                        if (guestSockets.getOrNull(peer) === socket) guestSockets[peer] = null
                        if (!closed) emit("peerLeft", JSONObject().put("peer", peer))
                    }
                }
            } catch (e: Exception) {
                if (!closed) emitError("部屋を作れませんでした。もう一度試してください。")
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
                    .put("address", device.address)
                    .put("bonded", true))
            }
        } catch (e: SecurityException) { /* 権限不足時は検索結果だけ */ }
        registerReceiver()
        try {
            if (a.isDiscovering) a.cancelDiscovery()
            a.startDiscovery()
        } catch (e: SecurityException) {
            emitError("近くのスマホを探せませんでした。Bluetoothの許可を確認してください。")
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
                emit("connected", JSONObject().put("name", deviceName(device)))
                startReader(socket, 0) {
                    if (!closed) emit("disconnected", JSONObject())
                }
            } catch (e: Exception) {
                if (!closed) emitError(
                    "つなげませんでした。相手が「部屋を作る」を押しているか確認して、もう一度試してください。")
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
                            .put("address", device.address)
                            .put("bonded", false))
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

    private fun writeTo(socket: BluetoothSocket, line: String) {
        io.execute {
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
    }

    /** ホストなら全ゲストへ、ゲストならホストへ送る */
    fun send(line: String) {
        val host = hostSocket
        if (host != null) writeTo(host, line)
        else guestSockets.filterNotNull().forEach { writeTo(it, line) }
    }

    /** ホストが特定のゲスト（0始まり）だけに送る */
    fun sendTo(peer: Int, line: String) {
        guestSockets.getOrNull(peer)?.let { writeTo(it, line) }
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
        guestSockets.filterNotNull().forEach {
            try { it.close() } catch (e: Exception) { }
        }
        guestSockets.clear()
        try { hostSocket?.close() } catch (e: Exception) { }
        hostSocket = null
    }
}
