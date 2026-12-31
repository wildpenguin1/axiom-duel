# 公理之外

横屏格斗游戏。牛顿、霍金、爱因斯坦、高斯、孟德尔、达尔文、特斯拉、冯·诺依曼、图灵和沈括可参加 1v1、3v3 接力、镜像对战和自由训练。安卓与 Windows 支持同版本局域网对战。

[当前版本](01%20当前版本/)　·　[历史版本](02%20历史版本/)　·　[工程文件](03%20工程文件/)　·　[测试记录](04%20测试记录/)　·　[项目资料](05%20项目资料/)

# 0.24.0

- 重绘血条和圆形头像框。大头像显示当前角色，3v3 的两个小头像标明出场顺序，已退场角色变暗并带斜线。
- 受击时实血立即扣除，金色残影短暂停留后加速追赶，接近实血时放慢。连击可累积残影，回血立即同步。残影只影响显示。
- 3v3 每轮 90 秒，最后 10 秒提醒。时间到时血量高的一方留场。平血时双方都有后备就同时换人，只有一方有后备则该方获胜，双方都无人可换则平局。
- 局域网 1v1 和 3v3 等待对方时可取消准备，保留已选阵容。双方确认后才交换完整阵容。
- 牛顿经典力学形态的普攻改为左直拳、右直拳、左摆拳、右上勾和双拳下砸。「绝对作用力」连打时左右手交替，保留原有判定和伤害。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.24.0/AxiomDuel-0.24.0-android-76-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.24.0/AxiomDuel-0.24.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.24.0)

# 0.23.0

- 第十位科学家沈括参战。点按或长按「造物」与「格物」，按不同顺序施放，能写下八种《梦溪笔谈》篇章。
- 铜鉴拦截飞行物。青色成像同步普攻，淡色成像提示对手的位置。成像施展技能只复制动作。
- 四个篇位可重复记录，满篇后替换最早的一篇。每篇让「沧海桑田」少耗一豆并附加对应效果。接力胜出保留余篇，发动奥义用完全部篇章。
- 沈括使用动态立绘、独立技能图标和八幅篇章图。奥义击杀后显示静态终结图，中文题字与题句在墨色中展开。图灵、冯·诺依曼和沈括的闪避与替身各有不同图标。
- 招式和飞行物采用通用标签，特斯拉可引燃油迹、使铜鉴导电，霍金的吸积盘可吸走石油。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.23.0/AxiomDuel-0.23.0-android-75-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.23.0/AxiomDuel-0.23.0.2-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.23.0)

# 0.22.1

- 孟德尔左侧的豌豆藤从画外长入，根部固定。花朵随风轻摆，豆荚稍后跟上。
- 达尔文身后的鹰收起爪子，展翼、下压后转入滑翔。远近两翼、翼尖和尾羽分别运动。
- 冯·诺依曼打响指时，中指先抵住拇指，再分节扣向掌心。拇指弹开时出现短促的闪光。
- 静态立绘、奥义图、战斗数值和操作方式保持不变。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.22.1/AxiomDuel-0.22.1-android-73-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.22.1/AxiomDuel-0.22.1.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.22.1)

# 0.22.0

- 冯·诺依曼改用双槽编程。按一技能，再按普攻、一技能、二技能或奥义，分别存入脉冲、中断、牵引或过载。写入成功后冷却 4 秒。
- 二技能一次执行全部指令，固定冷却 6 秒。一槽对应 4 个基础技，两槽可合成 10 个组合技。可重复写入，顺序不限。第二次编程直接预览合成结果。
- 基础技命中回一豆，组合技命中回两豆。多段只结算一次，空放和只打到场上道具不回豆。
- 冯·诺依曼和图灵的奥义中途不再插入全屏人物图。极小极大从锁定对手直接衔接核爆，保留蘑菇云与震屏。终结图只在奥义击杀后出现。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.22.0/AxiomDuel-0.22.0-android-72-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.22.0/AxiomDuel-0.22.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.22.0)

# 0.21.1

- 图灵上场后才开始学习，接力获胜换场时保留自己的进度。镜像对战分别记录训练度，连击中的同一招只在首次命中时计一次经验。
- AI 从开局就熟悉图灵的招式和移动能力。对手的招式和冷却通过本局观察学习。满智慧时每隔至少 12 秒可预判一次输入，不再显示对手按键。
- AI 接管时锁定操作，连续满两秒可按一技能手动接回，档位不变。受控立即交还。进攻、避险和替身后的追击按实际结果结算。
- 加快神经网络广播，三人战中图灵的出场编号移到能量豆下方。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.21.1/AxiomDuel-0.21.1-android-71-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.21.1/AxiomDuel-0.21.1.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.21.1)

# 0.21.0

- 九位科学家的 11 套立绘加入独立待机动作。角色会眨眼、移动视线、摆动衣袖，并与场景中的道具互动。
- 爱因斯坦的列车沿弯轨驶过。图灵抽动纸带时，纸带跟随手指和读带器，胸前的衬衫、马甲和领带保持自然。
- 主页和立绘大图新增「动态立绘」开关，默认开启，自动记住本机选择。保留静态立绘和原有奥义图，战斗数值与判定不变。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.21.0/AxiomDuel-0.21.0-android-70-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.21.0/AxiomDuel-0.21.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.21.0)

# 0.20.3

- 图灵长按普攻时也能避险。保守或激进档发现危险后，可以用闪避打断普攻最后一次判定之后的收招。手动技能和奥义仍优先。
- 智慧涌现可读取电脑对手成功发出的指令。界面显示读到的具体操作，两次读取至少间隔 12 秒。
- 训练度越高，图灵越少犹豫或采用次选。智慧 100 时，保守接管、激进接管和读写头二段偏离首选的概率分别降至 1%、3% 和 2%。二段会根据距离和墙角重新选招。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.20.3/AxiomDuel-0.20.3-android-69-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.20.3/AxiomDuel-0.20.3.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.20.3)

# 0.20.0

- 第九位角色艾伦·图灵参战。五段近战普攻沿朝向踏步，二技能「读写头」抓取后由 AI 自动选择回拉、膝击、绕后或换位。
- 一技能切换永不接管、保守接管、激进接管。AI 在本局观察双方行动，学习招式和冷却。接管后 1.5 秒内没有受控，回一豆并强化该决策。
- 神经网络在 3v3 接力换场时保留训练进度。智慧达到 100 时开启智慧涌现，读指令间隔 12 秒。四豆奥义「图灵测试」加入独立终结演出。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.20.0/AxiomDuel-0.20.0-android-66-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.20.0/AxiomDuel-0.20.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.20.0)

# 0.19.3

- 冯·诺依曼普攻第二击命中后可提前拨杆，第三击出手前能改方向。后拨先打正面再换边，背靠墙时向前让出位置。修正面朝左时第一拳跨步方向。
- 上拨、下拨后继续普攻，第四、五击自动追打标出的落点。放宽命中后的点按衔接时间，保留替身和保护机制。
- 二技能的五条路径固定在场地上。三条横线贯穿全场，两条斜线连接上下两路的两端，在场地中心交叉。施放时的朝向决定斜上、斜下对应哪条线。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.19.3/AxiomDuel-0.19.3-android-65-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.19.3/AxiomDuel-0.19.3.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.19.3)

# 0.19.2

- 牛顿第一形态「经典力学」恢复早期版本的魁梧造型、抱拳架势和重击动作，补齐跑动、连拳、受击与起身的过渡帧。
- 保留现有选人立绘、奥义插图、技能特效和第二形态「万有引力」。攻击节奏、位移、伤害和判定不变。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.19.2/AxiomDuel-0.19.2-android-64-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.19.2/AxiomDuel-0.19.2.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.19.2)

# 0.19.1

- 达尔文开局选路和每次切阶都有提示音，动物与植物的音色不同，五阶依次升调。
- 扩大达尔文两条路线的技能范围。寄生、弹簧拳、鳄颚翻滚和执火增加真实跨步，卷舒伸得更远，闭花扩大抓取和吞弹范围。技能伤害、冷却与普攻纵向判定保持不变。
- 松杆蛙跃在近身对手前收步，推杆可跳满距离或挂墙。普攻中提前按一、二技能可保留输入 0.4 秒，切阶仍执行按键当时的技能。
- 冯·诺依曼的立绘加强头顶反光。战斗中偶尔扫过一道贴合额头的亮光，不影响技能和判定。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.19.1/AxiomDuel-0.19.1-android-63-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.19.1/AxiomDuel-0.19.1.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.19.1)

# 0.19.0

- 新增第八位角色冯·诺依曼。五段普攻由机械臂执行，第三击可拨向上路或下路、推远、换边或挑飞，第四击追打落点。
- 一技能按顺序存储三条指令。松杆、前后存中路，上下存横排，斜向存斜上或斜下。每格独立恢复 4 秒。
- 二技能从按下时的位置按当前朝向展开五条路线，只有自己看见金色真路线。0.8 秒后执行，每次释放回一点奥义。可在普攻中使用，3 秒内追发会把冷却从 5 秒延长至 9 秒。
- 四点奥义「极小极大」锁定前方对手，逐一排除其余路线，以核爆收尾。新增专属动作、立绘、终结画面与训练预设。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.19.0/AxiomDuel-0.19.0-android-62-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.19.0/AxiomDuel-0.19.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.19.0)

# 0.18.0

- 达尔文用局部变形出招，补画 18 个过渡姿势。动物、植物两条路线分别演出「自然选择」，切阶时在本体上弹出单字圆印。
- 达尔文普攻随动作横向跨步，不跨纵轴。近战和远射的纵向容差统一为 44，松手满 0.25 秒重置拳序。扩大多项技能的攻击范围。
- 达尔文投矛、射箭、执火、倒木和特斯拉折返在收招后各留 2 秒续按。达尔文奥义落空后可在 2 秒内补抓，挂墙与鹰扑也有更长的操作时间。
- 高斯前两点距离至少 300，三角形面积至少 16000。无效落点显示「当前点位无法测量」，不消耗存量。取消三角领域的域外伤害免疫。
- 特斯拉五段普攻用时从 1.375 秒调至 1.65 秒。削弱普攻和电光驰跃的纵向位移，降低普攻、技能、电分身及防反伤害，奥义总伤害由 2800 调至 2240。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.18.0/AxiomDuel-0.18.0-android-61-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.18.0/AxiomDuel-0.18.0.4-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.18.0)

# 0.17.0

- 新增特斯拉。第五拳雷光冲拳、一技能冲刺或二技能瞬移电击命中，都会生成两道电分身，沿位移路线先后追击。
- 一技能可再次按下折返。二技能用方向键操纵电弧，再按一次瞬移到电弧处，电击周围目标。
- 有电分身时，按住普攻也能触发相位交换。防反成功会与一道分身换位，分身化为电流反击，不增加奥义点。
- 四点奥义发动「全球无线输电」。突进命中后架设特斯拉线圈，全球输电网络依次点亮，雷暴集中落下。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.17.0/AxiomDuel-0.17.0-android-57-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.17.0/AxiomDuel-0.17.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.17.0)

# 0.16.3

- 达尔文从第三拳开始，每拳命中或挥空都进化一阶。按住普攻跨阶连打，回到菌毒继续循环。松手满 0.15 秒重回第一拳，保留形态。
- 倒计时结束即可对战。达尔文选路前能移动、闪避和替身，也会受击。此时普攻和奥义禁用，一、二技能用于选路，联机双方独立选择。
- 修复寄生和弹簧拳在绘制技能轨迹时可能导致画面卡死的问题。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.16.3/AxiomDuel-0.16.3-android-56-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.16.3/AxiomDuel-0.16.3.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.16.3)

# 0.16.2

- 达尔文每阶改为三段普攻。前两拳保持形态，第三拳命中或挥空时进化。停手满 0.15 秒重回第一拳，保留当前形态。
- 动物与植物共用菌毒起手，后四阶各有独立动作。人类用石刃、重锤接火枪，青草用低扫、回旋接风刃。首次远射命中可续接近战，同一连段第二次远射命中后击倒。
- 战斗画面下方新增五阶演化条，标明当前形态和已打出的拳数。3v3 换战保留阶数，重新选择路线。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.16.2/AxiomDuel-0.16.2-android-55-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.16.2/AxiomDuel-0.16.2.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.16.2)

# 0.16.1

- 达尔文动物第四阶普攻改用带金雕翼羽的拳击动作。连续第四拳上勾，重置拳序后平打，犀角冲撞保留在一技能。
- 鹰击时双脚化为鹰爪，展翼、扑抓、扣肩升空和俯冲分段演出。按六名角色的受击姿势校准抓取位置。
- 植物路线的菌丝从脚下分枝延展，沿途长出菌簇，孢子随风散开。技能范围、减速、伤害和冷却不变。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.16.1/AxiomDuel-0.16.1-android-54-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.16.1/AxiomDuel-0.16.1.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.16.1)

# 0.16.0

- 新增达尔文。每轮开场用一技能选动物、二技能选植物。3v3 连胜保留演化阶数，可以换路线。
- 普攻每次出手推进一阶，停手只重置拳序。第五阶火枪追步或草叶回卷，同一连段第二次远射命中后击倒。
- 动物可挂墙下砸、犀角冲撞和鹰爪抓人升空。植物可扩展菌丝、暗藏藻浪、潜地缠绕和打坐返伤。各阶共用一、二技能冷却。
- 四点奥义「自然选择」从远古生命推演到最后一击。两条路线各有一次补抓机会和专属终结图。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.16.0/AxiomDuel-0.16.0-android-53-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.16.0/AxiomDuel-0.16.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.16.0)

# 0.15.2

- 统一地面普攻的连段判定。从普攻打出或挥空开始，连续松开满 0.15 秒，再按从 1A 起手。后摇内可以提前输入，继续按住或快速续按仍会接下一段。
- 修复爱因斯坦在时间、空间领域内可能漏掉短按预输入的问题。牛顿升空后的空中连段保留。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.15.2/AxiomDuel-0.15.2-android-52-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.15.2/AxiomDuel-0.15.2.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.15.2)

# 0.15.1

- 霍金一技能碰到对手立即爆炸，取消二次按键引爆。未碰到人时仍在板边或最远距离 850 处爆炸。飞行中接二技能仍可远程吸附，爆炸与抓取同时命中获得两豆。
- 零质量飞行速度从 2600 降到 2000，满质量保持 1200，速度随质量平滑变化。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.15.1/AxiomDuel-0.15.1-android-51-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.15.1/AxiomDuel-0.15.1.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.15.1)

# 0.15.0

- 重做霍金，保留四段移动普攻。黑洞质量每秒增加 2，移动速度随质量从 100% 平滑降至 65%。质量 50 开启被动引力，75 时飞行物伤害减半，满质量时普攻第三段抓取。
- 一技能直线发射黑洞，再按提前引爆。命中吸附、减速并增加 8 质量。二技能按下即吸，持续时间、吸力和范围随质量增长。松手按已用进度结算冷却，吸满固定 10 秒。
- 飞行中按二技能，黑洞停下并向四周吸附。霍金仍可走位和普攻。目标进入内圈时，爆炸和抓取同时命中，一次加两豆、13 质量。
- 奥义「黑洞蒸发」消耗四豆和全部质量，按释放时质量连续计算范围与伤害，基础伤害 2000 至 3700。新增质量条、技能指引、训练练习和对应人机策略。
- 飞行物统一接入公共判定，支持路径拦截、吞噬、减伤与来源判定。载人的正态波保留原有移动和伤害。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.15.0/AxiomDuel-0.15.0-android-50-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.15.0/AxiomDuel-0.15.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.15.0)

# 0.14.7

- 孟德尔播种时获得硬体，普通攻击仍扣血，无法打断播种。点按切换性状不会获得硬体。
- 高茎 3 秒成熟，矮茎 1.2 秒成熟。圆粒幼苗有 300 点生命，皱粒幼苗有 180 点。成熟后都无法摧毁。
- 矮茎攻击横向半径由 177 扩至 220，纵深同比扩大。圆粒和皱粒都能扫地，仍无法命中空中或受保护的对手。
- 牛顿万有引力形态的普攻、技能和奥义基础伤害下调约 10%。六段普攻基础伤害合计从 800 降至 720，天体坠落六段全中从 3000 降至 2700。经典力学形态不变。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.7/AxiomDuel-0.14.7-android-49-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.7/AxiomDuel-0.14.7.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.14.7)

# 0.14.6

- 高斯普攻首段移除硬体。正态波普通行程从 550 缩到 420，长按乘浪改为硬体。波浪按地面位置遮挡，增加落点刻度、前进方向和追踪配色。
- 三角领域持续伤害可对空。高斯在域内免疫来自域外的伤害，黑洞按爆心、豌豆按植株、飞行物按发射点判定。
- 高斯在内、敌人在外时，普攻自动命中，正态波不限距离追踪，波尾命中后返回。两者只造成伤害，不打断动作、击退或击飞。敌人入域或高斯出域即恢复普通判定。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.6/AxiomDuel-0.14.6-android-48-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.6/AxiomDuel-0.14.6.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.14.6)

# 0.14.5

- 替身落地后的前 0.2 秒只能走位，保持无敌，不能普攻、放技能或开奥义。保持按住普攻会等到后摇结束再起手，保护总时长不变。
- 缩窄五名角色普攻的纵向判定，远程普攻需要更精确地对线。保留正面距离、伤害和技能范围，同步调整人机出手判断。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.5/AxiomDuel-0.14.5-android-47-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.5/AxiomDuel-0.14.5.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.14.5)

# 0.14.4

- 孟德尔的高茎皱粒、矮茎皱粒和奥义藤蔓均按抓取处理。缠绕期间对手无法替身，孟德尔和豌豆可以继续造成伤害。
- 缠绕期间尝试替身不消耗奥义点，也不会进入冷却。松开后恢复正常判定。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.4/AxiomDuel-0.14.4-android-46-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.4/AxiomDuel-0.14.4.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.14.4)

# 0.14.3

- 修复孟德尔普攻命中被自己藤蔓缠住的对手却不扣血的问题。追击不会提前把目标击飞或推走。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.3/AxiomDuel-0.14.3-android-45-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.3/AxiomDuel-0.14.3.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.14.3)

# 0.14.2

- 双方穿过爱因斯坦的虫洞后，0.8 秒内任意方向折返都不会再次传送。保护结束时仍在门内，需要先离开再进入。期间照常受到攻击。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.2/AxiomDuel-0.14.2-android-44-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.2/AxiomDuel-0.14.2.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.14.2)

# 0.14.1

- 孟德尔四段普攻扩大近身判定，缩短起手，命中特效落在接触位置。普攻改用 24 张动作，行走改为 8 帧步态。
- 用青色高株、橙色矮苗、绿色圆粒和紫色皱粒区分性状。构建 43 移除技能区上方的文字栏。
- 豌豆和奥义伤害约降低 8%，保留三发储存、场上三株和奥义结束补满。

[安卓 APK 43](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.1/AxiomDuel-0.14.1-android-43-original.apk) · [Windows EXE 0.14.1.2](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.1/AxiomDuel-0.14.1.2-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.14.1)

# 0.14.0

- 新增孟德尔。点按切换豌豆性状，两键互滑原地播种。四种组合分别对应远近攻击、伤害和抓取，幼苗成熟前可以拆除。
- 新增奥义「自由组合定律」。16 株豌豆按 9∶3∶3∶1 协同攻击，场上的植株额外参战。结束后补满种子，留下两株随机幼苗。
- 翻修七张奥义终结图，保留原构图，加入双语字幕、胶片颗粒和短暂的镜头轻晃。
- 修复暂停后重新开始没有重新抽取随机角色的问题。固定位置不变，随机位仍可能抽回原角色。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.0/AxiomDuel-0.14.0-android-41-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.14.0/AxiomDuel-0.14.0.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.14.0)

# 0.13.5

- 修复 3v3 换人期间双方暂停状态不一致的问题。
- 修复键鼠同时按住同一招时提前松手、手柄快速点按丢失和鼠标轻微移动打断长按的问题。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.13.5/AxiomDuel-0.13.5-android-40-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.13.5/AxiomDuel-0.13.5.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.13.5)

# 0.13.4

- 推出 Windows 单文件版，支持同版本安卓联机、本地升级、键鼠操作和手柄热插拔。
- 下调霍金的黑洞爆炸伤害。普通连段最多造成 4500 点伤害，接入奥义后整套最多造成 6000 点。
- 修复安卓多指操作时摇杆、长按和滑动闪避可能提前松开的问题。

[安卓 APK 39](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.13.4/AxiomDuel-0.13.4-android-39-original.apk) · [Windows EXE](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.13.4/AxiomDuel-0.13.4.1-windows-x64.exe) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.13.4)

# 0.13.3

- 高斯的正态波抵达最远点或墙边后折返，可将对手带回身前。长按乘浪时可以对空。
- 调整近战普攻判定，让攻击范围贴合作图轨迹。测量线形成与三角闭合时，地面目标会短暂僵直。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.13.3/AxiomDuel-0.13.3-android-37-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.13.3)

# 0.13.2

- 修复爱因斯坦替换第三扇虫洞时没有传送，以及出门后立即被送回的问题。
- 高斯的测量点可存三发，每 3.5 秒补一发。测量线和三角领域使对手减速 30%，离开后持续半秒。
- 高斯普攻首段增加硬体，改善近战循环和远程接奥义的衔接，重做数列配对与求和演出。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.13.2/AxiomDuel-0.13.2-android-36-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.13.2)

# 0.13.1

- 调整联机操作采样和战斗推进，减少网络抖动时的画面停顿。
- 移除角色间的自动推挤，解决纵向交错时人物突然换位的问题。
- 缩短测量点充能时间，高斯的持续伤害保留数字与音效，取消反复受击和震屏。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.13.1/AxiomDuel-0.13.1-android-35-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.13.1)

# 0.13.0

- 新增高斯。命中积累数列，达到不同层数后提升移速、追加持续伤害或开启远程普攻。
- 新增测量连线、三角领域和正态波。奥义「等差数列求和」逐项扣血，最后汇总实际伤害。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.13.0/AxiomDuel-0.13.0-android-34-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.13.0)

# 0.12.0

- 新增安卓局域网 1v1 和 3v3，支持自动发现房间与手动输入地址。双方独立选人，后备角色换人时才揭晓。
- 修复霍金奥义动画和终结图播放期间背景音乐中断的问题。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.12.0/AxiomDuel-0.12.0-android-33-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.12.0)

# 0.11.4

- 重绘牛顿两种形态、爱因斯坦和霍金的角色立绘。
- 更新牛顿的两张奥义图和霍金的终结图，保留霍金指尖凝聚黑洞的动作。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.11.4/AxiomDuel-0.11.4-android-32-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.11.4)

# 0.11.3

- 缩短长按触发时间，霍金二技能改为储存两发，增强爱因斯坦回溯和放置虫洞的操作反馈。
- 调整牛顿陨石覆盖范围并允许替身。接力时爱因斯坦保留形态，奥义终结额外奖励一点奥义。
- 随机位置在开战前隐藏角色身份。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.11.3/AxiomDuel-0.11.3-android-31-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.11.3)

# 0.11.2

- 修复虫洞从不同方向进入时的传送判定。自由训练的对手生命归零后自动回满。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.11.2/AxiomDuel-0.11.2-android-30-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.11.2)

# 0.11.1

- 为牛顿、霍金和爱因斯坦分别调整人机战术，接力时考虑剩余阵容和奥义储备。
- 青年爱因斯坦命中后停步连打并挑飞对手。回溯落点新增 0.1 秒保护。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.11.1/AxiomDuel-0.11.1-android-29-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.11.1)

# 0.11.0

- 新增 3v3 接力，可固定出场顺序或让部分位置随机。换人继承奥义点，残血胜者获得少量恢复。
- 击杀后镜头拉近，败方慢动作落地，胜者摆出胜利姿势。接力中的每一轮都能触发奥义终结图。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.11.0/AxiomDuel-0.11.0-android-28-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.11.0)

# 0.10.3

- 调整虫洞与人物的前后遮挡。放置第二扇虫洞时立即传送。
- 修正爱因斯坦时停期间滑行和走路动作不自然的问题。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.10.3/AxiomDuel-0.10.3-android-27-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.10.3)

# 0.10.2

- 调整爱因斯坦的站姿与施法动作，重做回溯标记、虫洞漩涡、时停褪色和空间曲网效果。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.10.2/AxiomDuel-0.10.2-android-26-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.10.2)

# 0.10.1

- 更新爱因斯坦两张奥义图的台词，让光速、时间膨胀和光线偏折呼应战斗结果。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.10.1/AxiomDuel-0.10.1-android-25-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.10.1)

# 0.10.0

- 新增爱因斯坦。时间形态可召唤青年与老年分身、记录状态并回溯，空间形态可扭曲距离、设置虫洞。
- 加入时间与空间领域。时停结束时统一结算伤害，空间领域内可操控隐形投影，领域结束后切换形态。
- 缩短长按响应时间，改善人机躲避黑洞和预判引爆的表现。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.10.0/AxiomDuel-0.10.0-android-24-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.10.0)

# 0.9.0

- 重做首页、角色详情和分页选人，支持从首页直接切换出战角色。
- 霍金可以移动普攻，黑洞增加到三发，爆炸将对手拉向中心，改善普攻接奥义的衔接。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.9.0/AxiomDuel-0.9.0-android-23-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.9.0)

# 0.8.4

- 同一名霍金的两颗黑洞在引力圈相交时开始自然靠近并融合。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.8.4/AxiomDuel-0.8.4-android-22-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.8.4)

# 0.8.3

- 黑洞蒸发和引爆的基础伤害提高到 2000，满质量融合伤害提高到 2400。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.8.3/AxiomDuel-0.8.3-android-21-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.8.3)

# 0.8.2

- 黑洞蒸发和引爆的基础伤害提高到 1400，融合伤害随合并后的质量增加。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.8.2/AxiomDuel-0.8.2-android-20-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.8.2)

# 0.8.1

- 强化闪避和替身反馈，调整霍金坐姿受击、黑洞投放与归属判定，改善爆炸后接普攻的手感。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.8.1/AxiomDuel-0.8.1-android-19-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.8.1)

# 0.8.0

- 新增角色列表、双方选人、镜像对战和四档人机难度。牛顿和霍金的技能、数值与演出拆分为独立模块。
- 加入霍金专属奥义图，牛顿经典力学奥义改为起手时消耗奥义点。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.8.0/AxiomDuel-0.8.0-android-18-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.8.0)

# 0.7.1

- 修正霍金的轮椅坐姿，完善引力长臂普攻和离椅升空的奥义动作。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.7.1/AxiomDuel-0.7.1-android-17-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.7.1)

# 0.7.0

- 新增霍金和双黑洞机制。可以放置黑洞、引爆或融合，并发动奥义「事件视界」。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.7.0/AxiomDuel-0.7.0-android-16-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.7.0)

# 0.6.1

- 加入首页配乐和三首随机循环的战斗音乐。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.6.1/AxiomDuel-0.6.1-android-15-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.6.1)

# 0.6.0

- 调整开场移动、闪避保护和牛顿的空中普攻。引力弹弓拉回对手后，更容易衔接下一段攻击。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.6.0/AxiomDuel-0.6.0-android-14-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.6.0)

# 0.5.4

- 提高基础移动速度。摇杆推满时横向每秒移动 490 单位，纵向移动 280 单位。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.5.4/AxiomDuel-0.5.4-android-13-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.5.4)

# 0.5.3

- 加入八方向瞬移。可用摇杆配合闪避，也可直接上下滑动闪避键。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.5.3/AxiomDuel-0.5.3-android-12-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.5.3)

# 0.5.2

- 完美闪避成功后立即刷新瞬移，两个小技能的剩余冷却减半。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.5.2/AxiomDuel-0.5.2-android-11-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.5.2)

# 0.5.1

- 近距离脱身或完美闪避时可绕到对手背后，靠墙时调整双方落点。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.5.1/AxiomDuel-0.5.1-android-10-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.5.1)

# 0.5.0

- 加入破招和完美闪避，新增对应的训练练习。调整角色朝向、镜头跟随和人机反击策略。

[安卓 APK（重建版）](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.5.0/AxiomDuel-0.5.0-android-9-rebuilt.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.5.0)

# 0.4.2

- 双方开局各有两点奥义。猛砸会沿地面掀起地震波，蓄力可延长攻击距离。
- 调整脱身后的移动和保护时间，人机会根据对手能否脱身决定是否追击。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.4.2/AxiomDuel-0.4.2-android-8-original.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.4.2)

# 0.4.1

- 区分硬体、霸体和金刚体，调整普攻、技能与抓取对不同防御状态的打断效果。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.4.1/AxiomDuel-0.4.1-android-7-original.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.4.1)

# 0.4.0

- 重做牛顿的地面与空中动作。经典奥义在探身期间持续检测抓取，飞行普攻可以中途转向。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.4.0/AxiomDuel-0.4.0-android-6-original.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.4.0)

# 0.3.1

- 游戏定名《公理之外》，加入标题字标和游戏图标。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.3.1/AxiomDuel-0.3.1-android-5-original.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.3.1)

# 0.3

- 加入开场准备、倒地起身与连击保护。调整普攻衔接、击飞和落地反弹，增加命中顿帧与碎石特效。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.3/AxiomDuel-0.3-android-4-original.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.3)

# 0.2.1

- 调整奥义终结时印章的位置和大小，修正引力轨道的显示层次。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.2.1/AxiomDuel-0.2.1-android-3-original.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.2.1)

# 0.2

- 强化经典力学牛顿的体型，加入两种形态的专属奥义终结画面和回放。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.2/AxiomDuel-0.2-android-2-original.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.2)

# 0.1

- 首个可玩版本。牛顿拥有经典力学和万有引力两种形态，支持横屏触控、键盘对战与自由训练。

[安卓 APK](https://github.com/wildpenguin1/axiom-duel/releases/download/v0.1/AxiomDuel-0.1-android-1-original.apk) · [源码](https://github.com/wildpenguin1/axiom-duel/tree/v0.1)

---

官方版本永久免费。程序采用 [MIT](LICENSE) 许可，原创素材按[素材许可](03%20工程文件/assets/LICENSE.md)使用。详见[免责声明](03%20工程文件/DISCLAIMER.md)。
