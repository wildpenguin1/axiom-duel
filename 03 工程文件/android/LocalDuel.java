package game.newton.lab;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

// No Android dependencies: the same wire implementation runs in the loopback tests.
public final class LocalDuel {
    private static final int PORT = 39420, BEACON = PORT + 1, MAX = 1024;
    private static final String VERSION = "AXIOM-0192";
    private final BlockingQueue<String> events = new ArrayBlockingQueue<>(128);
    private final BlockingQueue<String> output = new ArrayBlockingQueue<>(64);
    private volatile boolean closed;
    private volatile Socket peer;
    private volatile ServerSocket listener;
    private volatile DatagramSocket radio;

    public void start(String request) {
        new Thread(new Runnable() { public void run() {
            try {
                if (request.equals("scan")) scan();
                else if (request.equals("host1") || request.equals("host3")) host(request.substring(4));
                else join(request);
            } catch (Exception ex) { fail("network"); }
            finally { close(); }
        }}, "DuelConnect").start();
    }

    public String poll() {
        StringBuilder all = new StringBuilder();
        for (int i=0; i<48; i++) {
            String event = events.poll();
            if (event == null) break;
            all.append(event).append('\n');
        }
        return all.toString();
    }

    public void send(String data) {
        if (closed) return;
        if (data.length() > MAX || !output.offer(data)) fail("slow");
    }

    private void emit(String data) {
        if (!closed && !events.offer(data)) fail("slow");
    }

    private synchronized void fail(String reason) {
        if (closed) return;
        events.clear();
        events.offer("error " + reason);
        close();
    }

    private static void release(Closeable s) {
        if (s != null) try { s.close(); } catch (IOException ignored) {}
    }

    public synchronized void close() {
        closed = true;
        release(peer);
        release(listener);
        release(radio);
    }

    private static boolean local(InetAddress ip) {
        return ip instanceof Inet4Address && (ip.isSiteLocalAddress() || ip.isLinkLocalAddress());
    }

    private static InetAddress parse(String ip) throws IOException {
        String[] parts = ip.split("\\.", -1);
        if (parts.length != 4) throw new IOException();
        byte[] bytes = new byte[4];
        for (int i=0;i<4;i++) {
            if (!parts[i].matches("[0-9]{1,3}") || Integer.parseInt(parts[i])>255) throw new IOException();
            bytes[i] = (byte)Integer.parseInt(parts[i]);
        }
        InetAddress addr = InetAddress.getByAddress(bytes);
        if (!local(addr)) throw new IOException();
        return addr;
    }

    private void scan() throws IOException {
        radio = new DatagramSocket(null);
        if (closed) return;
        radio.setReuseAddress(true);
        radio.bind(new InetSocketAddress(BEACON));
        byte[] data = new byte[64];
        while (!closed) {
            DatagramPacket p = new DatagramPacket(data, data.length);
            radio.receive(p);
            String msg = new String(data,0,p.getLength(),StandardCharsets.US_ASCII);
            if (local(p.getAddress()) && msg.matches(VERSION+" [13]"))
                emit("room " + p.getAddress().getHostAddress()+" "+msg.charAt(msg.length()-1));
        }
    }

    private void advertise(String mode, Set<InetAddress> destinations) {
        try (DatagramSocket udp = new DatagramSocket()) {
            radio = udp;
            udp.setBroadcast(true);
            byte[] data = (VERSION+" "+mode).getBytes(StandardCharsets.US_ASCII);
            while (!closed && listener != null && !listener.isClosed()) {
                for (InetAddress addr : destinations) {
                    try { udp.send(new DatagramPacket(data,data.length,addr,BEACON)); }
                    catch (IOException ignored) {}
                }
                Thread.sleep(850);
            }
        } catch (Exception ignored) { /* Direct address entry remains available. */ }
    }

    private void host(String mode) throws IOException {
        listener = new ServerSocket();
        if (closed) return;
        listener.setReuseAddress(true);
        listener.bind(new InetSocketAddress(PORT), 2);
        Set<InetAddress> targets = new HashSet<>();
        for (NetworkInterface nic : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            if (!nic.isUp() || nic.isLoopback() || nic.isPointToPoint()) continue;
            for (InterfaceAddress addr : nic.getInterfaceAddresses()) {
                if (!local(addr.getAddress())) continue;
                emit("address "+addr.getAddress().getHostAddress());
                if (addr.getBroadcast()!=null) targets.add(addr.getBroadcast());
            }
        }
        targets.add(InetAddress.getByAddress(new byte[]{-1,-1,-1,-1}));
        new Thread(new Runnable() { public void run() { advertise(mode, targets); }}, "DuelBeacon").start();
        while (!closed) {
            Socket s = listener.accept();
            peer = s;
            if (closed || !local(s.getInetAddress())) { release(s); continue; }
            configure(s);
            DataInputStream in = new DataInputStream(new BufferedInputStream(s.getInputStream()));
            DataOutputStream out = new DataOutputStream(new BufferedOutputStream(s.getOutputStream()));
            try {
                if (!VERSION.equals(read(in))) { release(s); continue; }
                write(out,VERSION+" "+mode);
            } catch (IOException e) { release(s); continue; }
            release(listener);
            connected(s,mode,in,out);
            return;
        }
    }

    private void join(String ip) throws IOException {
        InetAddress addr = parse(ip);
        Socket s = new Socket();
        peer = s;
        if (closed) return;
        s.connect(new InetSocketAddress(addr,PORT),3500);
        configure(s);
        DataInputStream in = new DataInputStream(new BufferedInputStream(s.getInputStream()));
        DataOutputStream out = new DataOutputStream(new BufferedOutputStream(s.getOutputStream()));
        write(out,VERSION);
        String hello = read(in);
        if (!hello.matches(VERSION+" [13]")) { fail("version"); return; }
        connected(s,hello.substring(hello.length()-1),in,out);
    }

    private void configure(Socket s) throws IOException {
        s.setTcpNoDelay(true);
        s.setSoTimeout(3000);
    }

    private static String read(DataInputStream in) throws IOException {
        int n = in.readUnsignedShort();
        if (n>MAX) throw new IOException();
        byte[] data = new byte[n];
        in.readFully(data);
        for (byte b : data) if (b<32 || b>126) throw new IOException();
        return new String(data, StandardCharsets.US_ASCII);
    }

    private static void write(DataOutputStream out, String text) throws IOException {
        byte[] data = text.getBytes(StandardCharsets.US_ASCII);
        out.writeShort(data.length);
        out.write(data);
        out.flush();
    }

    private void connected(Socket s,String mode,DataInputStream in,DataOutputStream out) throws IOException {
        s.setSoTimeout(6500);
        emit("peer "+s.getInetAddress().getHostAddress()+" "+mode);
        new Thread(new Runnable() { public void run() {
            try {
                while (!closed) {
                    String data = output.poll(1, TimeUnit.SECONDS);
                    write(out,data==null ? "" : data);
                }
            } catch (Exception e) { fail("lost"); }
        }}, "DuelSend").start();
        try {
            while (!closed) {
                String packet = read(in);
                if (!packet.isEmpty()) emit("data "+packet);
            }
        } catch (IOException e) { fail("lost"); }
    }
}
