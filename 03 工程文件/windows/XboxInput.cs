using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace AxiomDuel {
    // WebView2 normally exposes standard gamepads. XInput covers Xbox controllers when
    // the runtime doesn't publish them. No polling while the window is inactive.
    sealed class XboxInput : IDisposable {
        [StructLayout(LayoutKind.Sequential)]
        struct State {
            internal uint Packet;
            internal ushort Buttons;
            internal byte LeftTrigger, RightTrigger;
            internal short X, Y, RightX, RightY;
        }
        [DllImport("xinput1_4.dll", EntryPoint = "XInputGetState")]
        static extern uint GetState(uint slot, out State state);

        readonly Timer timer = new Timer { Interval = 16 };
        readonly Action<string> post;
        readonly Form window;
        int slot = -1;
        uint packet;
        static readonly int[] Standard = { 4096,8192,16384,32768,256,512,0,0,32,16,64,128,1,2,4,8 };

        internal XboxInput(Form window, Action<string> post) {
            this.window = window;
            this.post = post;
            timer.Tick += Sample;
            timer.Start();
        }

        void Sample(object sender, EventArgs args) {
            if (!window.ContainsFocus) return;
            try {
                State state;
                if (slot >= 0) {
                    if (GetState((uint)slot, out state) == 0) {
                        if (packet != state.Packet) Report(state);
                        return;
                    }
                    slot = -1;
                    post("pad -1 0 0");
                }
                for (uint i = 0; i < 4; i++) {
                    if (GetState(i, out state) != 0) continue;
                    slot = (int)i;
                    timer.Interval = 16;
                    Report(state);
                    return;
                }
                timer.Interval = 700;
            } catch (DllNotFoundException) { timer.Stop(); }
        }

        void Report(State state) {
            packet = state.Packet;
            int mask = 0;
            for (int i = 0; i < Standard.Length; i++)
                if ((state.Buttons & Standard[i]) != 0) mask |= 1 << i;
            post("pad " + mask + " " + state.X + " " + (-state.Y));
        }

        public void Dispose() { timer.Dispose(); }
    }
}
