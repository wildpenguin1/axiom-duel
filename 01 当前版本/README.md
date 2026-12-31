# 公理之外 0.24.0

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.24.0/AxiomDuel-0.24.0-android-76-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.24.0/AxiomDuel-0.24.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.24.0) · [更新日志](../README.md)

- 重绘血条和圆形头像框。大头像显示当前角色，3v3 的两个小头像标明出场顺序，已退场角色变暗并带斜线。
- 受击时实血立即扣除，金色残影短暂停留后加速追赶，接近实血时放慢。连击可累积残影，回血立即同步。残影只影响显示。
- 3v3 每轮 90 秒，最后 10 秒提醒。时间到时血量高的一方留场。平血时双方都有后备就同时换人，只有一方有后备则该方获胜，双方都无人可换则平局。
- 局域网 1v1 和 3v3 等待对方时可取消准备，保留已选阵容。双方确认后才交换完整阵容。
- 牛顿经典力学形态的普攻改为左直拳、右直拳、左摆拳、右上勾和双拳下砸。「绝对作用力」连打时左右手交替，保留原有判定和伤害。

## 安装

安卓构建 76 沿用 0.23.0 的本地调试签名，使用正式包名。Windows 文件版本 0.24.0.1，适用于 64 位 Windows 10 / 11。下载后双击 EXE，首次启动会将程序放进当前用户的独立目录。联机双方请都更新至 0.24.0。

[操作和联机说明](../05%20项目资料/) · [构建方法](../03%20工程文件/)

## SHA-256

- 安卓 APK · `4438937b8463d2e00f12ee3a32052aec6a97b60a3bde28a4e6fe61992cf1bfea`
- Windows EXE · `9ae268e419168c37a24f007b884a9da0820b9f7b02ea2d9db4c28fdc1c581e6b`
