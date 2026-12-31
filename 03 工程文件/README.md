# 工程文件

本页命令均在 `03 工程文件` 目录执行。旧版本标签沿用当年的目录布局，请按各自的 README 操作。

## 本地运行

在工程目录运行 `node build.cjs`，用浏览器打开生成的 `play/index.html`。美术图集已包含在仓库中，构建与战斗逻辑测试无需安装 npm 依赖。

## 动态立绘

角色入口的 `images` 分别登记静态图、场景和人物。构建时 [portrait-bind.cjs](src/portrait-bind.cjs) 烘焙关节与网格，[joints.js](src/joints.js) 绘制人物，[live.js](src/live.js) 控制待机动作、衣物、道具和场景。关闭动态立绘时直接绘制静态图。动态绘制时使用空场景和独立人物，避免重复绘制角色或道具。奥义使用原有演出。

改动作后运行 `node --test tests/illustrations.cjs` 检查关节、衣物及道具，再从主页和立绘大图检查开关。

## 角色开发

游戏的角色入口是 [角色注册表](src/characters/index.js)。目前有十个独立角色模块。另见[爱因斯坦](src/characters/einstein/)、[高斯](src/characters/gauss/)、[孟德尔](src/characters/mendel/)、[达尔文](src/characters/darwin/)、[特斯拉](src/characters/tesla/)、[冯·诺依曼](src/characters/neumann/)、[图灵](src/characters/turing/)和[沈括](src/characters/shen/)。角色代码引用公共规则，角色之间不互相导入。

### 中国科学家的奥义终结画面

在角色模块标记 `origin: 'CN'`，视图配置 `inkFinish`，由 [共享终结画面](src/finish.js) 同时处理奥义击杀与回放。以[沈括](src/characters/shen/view.js)为例，`art` 是静态奥义图，`titleArt` 和 `verseArt` 是透明墨底题字和中文题句。`title` 与 `verse` 记录图上的原文。只用中文，从左向右显现题字和题句，不加外语字幕。按构图选择横向中心 `x`，避开人物脸、手和道具。

### 科学家的技能属于什么属性？

新招式在角色模块按生效阶段声明 [标签](src/core/traits.js)。用 `moves({ bolt: '范围 放电 点火' })` 描述招式，在实际判定时调用场上物检测。场上物通过 `surfaces` 暴露位置与标签，通过 `react` 处理对应反应。新增人物不用向沈括模块写入角色名。

[飞行物](src/core/projectiles.js)注册后默认可拦截。用 `shots.define('example.arrow', { tags: ['点火'] })` 补充属性，特殊弹可设 `blockable: false`。射线与人物位移分开处理。参考[沈括的油面和铜鉴](src/characters/shen/book.js)以及[交互测试](tests/shen.cjs)。

| 需求 | 牛顿 | 霍金 |
| --- | --- | --- |
| 改伤害、范围、冷却与时机 | [config.js](src/characters/newton/config.js) | [config.js](src/characters/hawking/config.js) |
| 改招式与形态 | [技能](src/characters/newton/skills.js)、[经典力学](src/characters/newton/classic.js)、[万有引力](src/characters/newton/gravity.js) | [技能](src/characters/hawking/skills.js)、[黑洞](src/characters/hawking/blackhole.js) |
| 调人机策略 | [ai.js](src/characters/newton/ai.js) | [ai.js](src/characters/hawking/ai.js) |
| 查角色信息、技能说明与训练入口 | [view.js](src/characters/newton/view.js) | [view.js](src/characters/hawking/view.js) |
| 改奥义演出 | [ultimate.js](src/characters/newton/ultimate.js) | [ultimate.js](src/characters/hawking/ultimate.js) |

### 调整数值

时间单位为秒，距离使用场地坐标，伤害是连击衰减前的基础值。牛顿冲撞看 `classic.dash`，蓄力砸地看 `classic.smash`，地空共享冷却看 `gravity.oneCD` 和 `gravity.twoCD`。霍金黑洞牵引看 `fieldForce.pull` 和 `fieldForce.maxPull`，蒸发时间看 `horizon.life`，融合和蒸发伤害看 `blast`。技能页和战斗按钮从同一份配置读取冷却。

[公共规则](src/core/rules.js)负责抗打断、移动与破招判定。[难度](src/core/difficulty.js)定义四档决策节奏。[战斗循环](src/battle.js)管理输入、受击、保护、计时与胜负。保持每帧处理顺序，特别是停顿、独占演出、黑洞、比赛计时、飞行物与双方动作。

### 新增角色

1. 在 `src/characters/<id>/` 创建模块，参考 [霍金入口](src/characters/hawking/index.js) 或 [牛顿入口](src/characters/newton/index.js)。定义唯一的 `id`、名字、技能标签、抗打断、消耗和冷却。用 `createState()` 为每个出战者创建私有状态，避免镜像对局共享数组。
2. 实现 `cast(game, f, key)`、`attack(game, f, opponent, dt)` 和 `ai(game, f, opponent, dt)`。使用 `game.act`、`game.hurt` 和 `game.botAction` 接入共用判定。可选的 `beforeClock` 按角色执行，`projectiles` 每个注册角色每帧执行一次。
3. 在 `view.js` 实现绘制、技能图标、立绘定位、技能页、三项训练预设、对手练习与终结演出。将独立图片写入角色入口的 `images`，路径相对 `assets/`，图片键须全局唯一。图集仍由 `assets/compiled/bounds.json` 索引。
4. 在注册表数组末尾加入 `require('./<id>/index.js')`，选人和角色列表会读取新条目。首页依注册顺序逐个切换角色。构建只支持字面量相对路径的 CommonJS 导入，需写出 `.js` 扩展名。
5. 在 `.gitignore` 逐项放行新增游戏文件。运行 `node build.cjs` 和下方测试，验证双方互换、同角色对局、四档人机、训练和奥义回放。

## 测试

建议使用 Node.js 22 或更高版本。为避开本地未跟踪的旧辅助脚本，在工程目录用 PowerShell 执行以下命令。

```powershell
$tests = @(git ls-files -- 'tests/*.cjs')
node --test @tests
```

## 安卓调试包

在 Windows 上准备 Node.js、JDK 17、Android SDK Platform 35 和 Build Tools 35。按 `android/build.ps1` 中的相对路径将工具放在 `.build` 下，运行 `./android/build.ps1`。签名和 APK 在本地生成，均不纳入版本控制。

## Windows 构建与验证

在工程目录运行 `./windows/build.ps1`。脚本从安卓清单和联机源码读取版本，下载并校验指定的 WebView2 SDK，使用系统 .NET Framework 编译器打包。同一游戏版本只更新 Windows 客户端时递增 `-Revision`，例如 `./windows/build.ps1 -Revision 2`。版本号的第四段仅用于 Windows 更新。

运行 `./windows/build.ps1 -Verify` 在 `.build/win` 内独立验证更新、隐藏窗口输入与联机。验证需要 `.build/jdk-17*/bin` 下的 JDK 17。测试副本只使用本机回环地址，安卓 Java 端按脚本回应选人、输入和校验消息。实体设备仍需另测手柄驱动、网络和防火墙。

## 开源许可与免责声明

**官方版本永久免费，项目方永不商业化。** 第三方可按下列许可商用，并自行承担其发行、运营与售后责任。

| 内容 | 许可 | 再发布时的主要要求 |
| --- | --- | --- |
| 程序代码、构建脚本、测试和配套技术文档 | [MIT](LICENSE) | 在软件副本或实质性部分中保留版权与许可声明 |
| 原创插画、角色图集、技能图标、游戏台词等 | [CC BY 4.0](assets/LICENSE.md) | 注明作者、来源、许可与修改情况，保留相关声明 |

同时分发代码和素材时，请分别遵守两种许可。项目按现状提供，在法律允许的最大范围内不提供担保、不承担责任。详见[开源与免责声明](DISCLAIMER.md)及[素材署名示例](assets/LICENSE.md#如何署名)。
