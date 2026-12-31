package game.newton.lab;

// A scripted opponent using the Android transport. Only the test build uses loopback.
public final class Peer {
    private static String require(LocalDuel net, String prefix) throws Exception {
        long deadline = System.nanoTime()+8000000000L;
        while (System.nanoTime()<deadline) {
            String events = net.poll();
            if (events.contains(prefix)) return events;
            if (events.contains("error")) throw new Exception(events);
            Thread.sleep(2);
        }
        throw new Exception("No " + prefix);
    }

    public static void main(String[] args) throws Exception {
        boolean host = args[0].equals("host1");
        LocalDuel net = new LocalDuel();
        try {
            if (!host) {
                net.start("scan");
                require(net, "room 127.0.0.1 3");
                net.close();
                net = new LocalDuel();
            }
            net.start(host ? "host1" : "127.0.0.1");
            // poll drains a batch. The peer event can arrive together with ready.
            String batch = require(net, "peer 127.0.0.1 " + (host ? 1 : 3));
            if (host) net.send("[\"accept\"]");
            long deadline = System.nanoTime()+18000000000L;
            int frames = 0;
            while (System.nanoTime()<deadline) {
                for (String event : batch.split("\n")) {
                    if (event.startsWith("error") && frames >= 120) return;
                    if (event.startsWith("error")) throw new Exception(event);
                    if (!event.startsWith("data ")) continue;
                    String data = event.substring(5);
                    if (data.startsWith("[\"ping\",")) net.send(data.replace("ping", "pong"));
                    // The Windows player withdraws the first ticket and readies again.
                    if (data.equals("[\"ready\",2]")) net.send("[\"ready\",1]");
                    if (data.equals("[\"lock\",2,1]")) net.send("[\"lock\",1,2]");
                    if (data.startsWith("[\"team\",")) net.send(host
                            ? "[\"team\",[\"hawking\"],17]"
                            : "[\"team\",[\"hawking\",\"tesla\",\"turing\"],17]");
                    if (data.startsWith("[\"input\",")) {
                        if (!data.startsWith("[\"input\",1," + frames + ",")) throw new Exception("sequence");
                        frames++;
                        net.send(data);
                    }
                    if (data.startsWith("[\"verify\",")) net.send(data);
                }
                Thread.sleep(1);
                batch = net.poll();
            }
            throw new Exception("Session timeout");
        } finally { net.close(); }
    }
}
