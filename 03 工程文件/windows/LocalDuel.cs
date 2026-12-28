using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using System.Threading;

namespace AxiomDuel {
    // Same local-only, length-prefixed ASCII stream as android/LocalDuel.java.
    // UI and simulation never block on a network read, connect or write.
    sealed class LocalDuel : IDisposable {
        const int Port = 39420, Beacon = Port + 1, Max = 1024;
        readonly BlockingCollection<string> outgoing = new BlockingCollection<string>(64);
        readonly Action<string> deliver;
        readonly object sync = new object();
        volatile bool closed;
        TcpClient peer;
        TcpListener listener;
        UdpClient radio;

        internal LocalDuel(Action<string> callback) { deliver = callback; }

        void Run(Action work, string error) {
            var thread = new Thread(delegate() {
                try { work(); }
                catch (Exception) { if (error != null) Fail(error); }
            });
            thread.IsBackground = true;
            thread.Start();
        }

        internal void Start(string request) {
            Run(delegate {
                if (request == "scan") Scan();
                else if (request == "host1" || request == "host3") Host(request.Substring(4));
                else Join(Parse(request));
            }, "network");
        }

        internal void Send(string text) {
            if (!closed && (text.Length > Max || !outgoing.TryAdd(text))) Fail("slow");
        }

        public void Dispose() {
            lock (sync) {
                if (closed) return;
                closed = true;
                if (radio != null) radio.Close();
                if (peer != null) peer.Close();
                if (listener != null) listener.Stop();
            }
        }

        void Fail(string reason) {
            lock (sync) {
                if (closed) return;
                Dispose();
                deliver("error " + reason);
            }
        }

        static bool Local(IPAddress ip) {
            if (ip.AddressFamily != AddressFamily.InterNetwork) return false;
            var b = ip.GetAddressBytes();
            return b[0] == 10 || (b[0] == 172 && b[1] >= 16 && b[1] <= 31) ||
                (b[0] == 192 && b[1] == 168) || (b[0] == 169 && b[1] == 254);
        }

        static IPAddress Parse(string text) {
            var parts = text.Split('.');
            var bytes = new byte[4];
            if (parts.Length != 4) throw new FormatException();
            for (int i = 0; i < 4; i++)
                if (parts[i].Length > 3 || !byte.TryParse(parts[i], System.Globalization.NumberStyles.None,
                        System.Globalization.CultureInfo.InvariantCulture, out bytes[i])) throw new FormatException();
            var ip = new IPAddress(bytes);
            if (!Local(ip)) throw new FormatException();
            return ip;
        }

        void Scan() {
            var source = new IPEndPoint(IPAddress.Any, 0);
            using (var udp = new UdpClient(AddressFamily.InterNetwork)) {
                lock (sync) {
                    if (closed) return;
                    radio = udp;
                    udp.Client.SetSocketOption(SocketOptionLevel.Socket, SocketOptionName.ReuseAddress, true);
                    udp.Client.Bind(new IPEndPoint(IPAddress.Any, Beacon));
                }
                while (!closed) {
                    byte[] packet = udp.Receive(ref source);
                    if (!Local(source.Address) || packet.Length > 64) continue;
                    var data = Encoding.ASCII.GetString(packet).Split(' ');
                    if (data.Length == 2 && data[0] == Build.Protocol &&
                        (data[1] == "1" || data[1] == "3"))
                        deliver("room " + source.Address + " " + data[1]);
                }
            }
        }

        void Advertise(string mode) {
            var targets = new HashSet<IPAddress> { IPAddress.Broadcast };
            foreach (var nic in NetworkInterface.GetAllNetworkInterfaces()) {
                if (nic.OperationalStatus != OperationalStatus.Up || nic.NetworkInterfaceType == NetworkInterfaceType.Ppp) continue;
                foreach (var entry in nic.GetIPProperties().UnicastAddresses) {
                    if (!Local(entry.Address)) continue;
                    deliver("address " + entry.Address);
                    var bytes = entry.Address.GetAddressBytes();
                    var mask = entry.IPv4Mask.GetAddressBytes();
                    for (int i = 0; i < bytes.Length; i++) bytes[i] |= (byte)~mask[i];
                    targets.Add(new IPAddress(bytes));
                }
            }
            using (var udp = new UdpClient(AddressFamily.InterNetwork)) {
                udp.EnableBroadcast = true;
                while (!closed && listener.Server != null && listener.Server.IsBound) {
                    byte[] packet = Encoding.ASCII.GetBytes(Build.Protocol + " " + mode);
                    foreach (var target in targets) {
                        try { udp.Send(packet, packet.Length, new IPEndPoint(target, Beacon)); }
                        catch (SocketException) { /* Manual joining is still available. */ }
                    }
                    Thread.Sleep(850);
                }
            }
        }

        bool Attach(TcpClient client) {
            lock (sync) {
                if (closed) return false;
                peer = client;
                client.NoDelay = true;
                client.ReceiveTimeout = client.SendTimeout = 3000;
                return true;
            }
        }

        void Host(string mode) {
            lock (sync) {
                if (closed) return;
                listener = new TcpListener(IPAddress.Any, Port);
                listener.Start(2);
            }
            Run(delegate { Advertise(mode); }, null);
            while (!closed) {
                using (var client = listener.AcceptTcpClient()) {
                    if (!Local(((IPEndPoint)client.Client.RemoteEndPoint).Address)) continue;
                    if (!Attach(client)) return;
                    try {
                        if (Read(client.GetStream()) != Build.Protocol) continue;
                        Write(client.GetStream(), Build.Protocol + " " + mode);
                    } catch (IOException) { continue; }
                    listener.Stop();
                    Connected(client, mode);
                    return;
                }
            }
        }

        void Join(IPAddress address) {
            using (var client = new TcpClient(AddressFamily.InterNetwork)) {
                if (!Attach(client)) return;
                if (!client.ConnectAsync(address, Port).Wait(3500)) throw new TimeoutException();
                Write(client.GetStream(), Build.Protocol);
                string hello = Read(client.GetStream());
                if (hello != Build.Protocol + " 1" && hello != Build.Protocol + " 3") {
                    Fail("version");
                    return;
                }
                Connected(client, hello.Substring(Build.Protocol.Length + 1));
            }
        }

        static void Write(Stream stream, string text) {
            byte[] data = new byte[2 + text.Length];
            data[0] = (byte)(text.Length >> 8);
            data[1] = (byte)text.Length;
            Encoding.ASCII.GetBytes(text, 0, text.Length, data, 2);
            stream.Write(data, 0, data.Length);
        }

        static string Read(Stream stream) {
            int high = stream.ReadByte(), low = stream.ReadByte();
            if (high < 0 || low < 0) throw new EndOfStreamException();
            int length = high * 256 + low;
            if (length > Max) throw new IOException("Frame too large");
            var bytes = new byte[length];
            for (int pos = 0; pos < length;) {
                int n = stream.Read(bytes, pos, length - pos);
                if (n == 0) throw new EndOfStreamException();
                pos += n;
            }
            foreach (byte b in bytes) if (b < 32 || b > 126) throw new IOException("Invalid frame");
            return Encoding.ASCII.GetString(bytes);
        }

        void Connected(TcpClient client, string mode) {
            client.ReceiveTimeout = 6500;
            var stream = client.GetStream();
            deliver("peer " + ((IPEndPoint)client.Client.RemoteEndPoint).Address + " " + mode);
            Run(delegate {
                while (!closed) {
                    string data;
                    Write(stream, outgoing.TryTake(out data, 1000) ? data : "");
                }
            }, "lost");
            try {
                using (var input = new BufferedStream(stream, 4096)) {
                    while (!closed) {
                        var message = Read(input);
                        if (message.Length != 0) deliver("data " + message);
                    }
                }
            } catch (IOException) { Fail("lost"); }
        }
    }
}
