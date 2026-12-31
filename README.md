# 蓝色大肥鱼桌宠

一只基于蓝色大肥鱼意象进行二次创作的 Windows 桌面宠物。她会跟随本地时间作息，能被拖动、点击、投喂和摸头，也会在你从锁屏回来时随机伸懒腰或被惊醒。

> 本项目是社区二创，不隶属于、也不代表 DeepSeek 官方。仓库中的角色立绘来自项目发起者提供的创作素材；如需公开分发，请确认你拥有对应素材的使用与再授权权利。

## Ciallo～☆ 小鲸鱼来报到啦！

她把白饭叫作「推理燃料」。吃饱了就沿桌边巡逻，偶尔还会染橘发假装自己是 Claude。可惜头发染好了，鲸鱼围裙忘了换。

| 待机 | 加满推理燃料 | 橘发伪装 |
| :---: | :---: | :---: |
| ![微笑待机](docs/neutral.png) | ![双手捧饭](docs/feed.png) | ![橘发伪装](docs/claude.png) |
| ![打招呼](docs/ciallo.png) | ![抱鲸鱼](docs/toy.png) | ![洗碗](docs/wash.png) |
| Ciallo～☆ | 抱抱小鲸鱼 | 饭后值日 |

以上是 Electron 实际窗口截图。双击打开聊天，正文为 18px，窗口最大 560 × 680，关闭时恢复桌宠位置。

<details>
<summary>查看聊天窗口</summary>

<img src="docs/open-chat.png" alt="聊天界面与输入栏" width="420">

</details>

右键选择「陪她玩」里的 Ciallo、散步或橘发伪装，也可以单击摸头、右键投喂。八段互动语音使用「鲸鲸」甜美日常音色，在本地合成，随桌宠离线播放。右键「互动语音」可切换语音，偏好会保存。自动闲逛保持安静。

人设灵感来自 [Whale-chan](https://github.com/Neko3000/deepseek-whalechan) 的米饭主题，橘发是本项目的玩笑彩蛋。

## 桌面巡逻与好感度

| 朝前迈步 | 好感归零 | 好感满分 |
| :---: | :---: | :---: |
| ![侧身散步](docs/profile.png) | ![分身罢工](docs/strike.png) | ![害羞表白](docs/love.png) |

[试听 Ciallo](assets/voice/ciallo.mp3) · [试听投喂](assets/voice/feed.mp3) · [试听罢工](assets/voice/strike.mp3)

右键菜单顶部会显示好感度，初始 50，重启保留。摸头 +2、投喂 +5、抱鲸鱼 +3、Ciallo +1，绊倒 −5、转晕 −10。连续互动间隔至少 1.2 秒计分一次。归零时分身罢工，满分时会害羞表白。投喂就能让罢工的小鲸鱼消气。

设置中有两个独立选项，均默认关闭。

- **桌面新文件互动** 监听 Windows 当前用户桌面目录，新增或重命名时按文件名判断反应。仅在本机读取图标坐标，不截图、不读文件内容，也不会把文件名交给聊天模型。无法定位或关闭自动散步时原地回应。批量复制会合并，睡觉、聊天和忙碌时会略过。
- **允许鼠标恶作剧** 好感降到零时，如果没有按住鼠标且指针静止，尝试向右移动 12 像素一次。不会点击、拖动或持续接管。

## 功能

- 透明、无边框、置顶桌宠窗口与系统托盘
- 常态约 `340 × 430` 桌宠交互区域，靠近屏幕边缘不会拉伸气泡
- 待机呼吸浮动与 2.8-7 秒不定时眨眼
- 点击、双击、拖拽、鼠标悬停和键盘操作反馈
- 右键菜单：聊天、投喂、摸头、陪玩、置顶、设置、隐藏、退出
- 生理时钟：清晨、专注、午饭、下午、晚间、睡眠七段状态
- 自动散步、洗碗、加班喝咖啡、抱鲸鱼玩偶、坐下和睡觉场景
- 头发、脸蛋、腿部区域感应：卖萌、害羞、绊倒，连续绊倒后会拿手帕哭哭
- 饥饿咕咕叫、震惊蘑菇云、双枪模式、飞行、涨价和模型梗台词
- 随机闲置彩蛋与 31 张固定锚点 PNG 表情、道具和动作帧
- 监听 Windows 锁屏、解锁和系统恢复事件
- 解锁后随机触发“伸懒腰”或“惊醒”
- 内置聊天面板，保留最近十轮上下文
- 默认使用免 Key 的 Pollinations OpenAI 兼容接口
- 可切换 DeepSeek 或任意 OpenAI 兼容 API
- API Key 使用 Electron `safeStorage` 调用系统能力加密后落盘

## 快速开始

环境要求：Windows 10/11、Node.js 20 或更高版本。

```powershell
npm install
npm start
```

直接双击仓库根目录的 `启动大肥鱼.cmd` 即可。启动器会自动切换到正确的项目目录；如果依赖尚未安装，它会自动执行 `npm install`，随后启动桌宠。正常启动后命令窗口会自动关闭。

交互方式：

| 操作 | 反馈 |
| --- | --- |
| 鼠标悬停 | 抬头轻晃并显示当前作息台词 |
| 散步时经过头发 | 随机眯眼卖萌或自信 pose |
| 散步时经过脸蛋 | 捂脸害羞、脸红 |
| 散步时经过腿 | 绊倒；短时间多次绊倒后会拿手帕哭哭 |
| 单击 | 触发点击台词和爱心粒子 |
| 双击 | 打开聊天面板 |
| 按住拖动 | 移动桌宠，松手后给出拖拽反馈 |
| 快速绕圈拖动 | 松手后触发晕眩、转圈星星与专属台词 |
| 右键 | 回应“干嘛？”并打开桌宠菜单与设置入口 |
| `Enter` / 空格 | 聚焦宠物后打开聊天 |

关闭聊天或设置窗口不会退出桌宠；请从托盘或右键菜单选择“退出大肥鱼”。

## 模型设置

右键桌宠并选择“设置”。

### 免费模型（默认）

- API 地址：`https://text.pollinations.ai/openai`
- 模型：`openai-fast`
- 不要求 API Key

免费公共服务可能有频率限制、可用性波动或隐私条款变化。不要发送密码、身份证号、内部代码等敏感内容。

### DeepSeek

- API 地址：`https://api.deepseek.com/chat/completions`
- 模型：`deepseek-chat`
- 在设置页填写你自己的 API Key

Key 不会发送到渲染页面，也不会写入仓库。主进程只在发起模型请求时解密使用。

### 自定义 OpenAI 兼容服务

选择“自定义”，填写完整的 HTTPS Chat Completions 地址、模型名与可选 API Key。当前版本仅支持非流式响应。

## 开发与验证

```powershell
npm test
npm run check
npm run pack
```

- `npm test`：测试生理时钟、行为目录与聊天请求构造
- `npm run check`：检查关键文件存在且所有脚本语法有效
- `npm run pack`：生成未安装目录，用于快速验证 Electron 打包
- `npm run dist`：生成 NSIS 安装包和便携版

可以用内置截图模式检查指定动作在真实透明窗口中的构图：

```powershell
.\node_modules\.bin\electron.cmd . --smoke-test --smoke-action=ciallo --smoke-wait=520 --smoke-dir=.\work\smoke-ciallo
```

打包产物位于 `dist/`。

## 项目结构

```text
deepfish-desktop-pet/
├─ assets/                 # 原始立绘与固定锚点动作帧
├─ scripts/                # 静态检查与动作帧处理脚本
├─ src/
│  ├─ main/                # 窗口、托盘、系统事件、模型请求、设置存储
│  ├─ renderer/            # 桌宠、聊天与设置界面
│  ├─ shared/              # 可独立测试的作息与行为目录
│  └─ preload.cjs          # 最小化 IPC 桥接
└─ test/                   # Node.js 内置测试
```

## 更换角色素材

运行时由 src/renderer/pose.js 在 438 × 495 画布上组合 assets/frames/ 中的立绘。站姿共用待机裙摆和鞋袜，散步使用三视图侧面素材 frame-profile.png，按方向镜像并分层绘制鞋袜和裙摆。原来的 walk 和 walk-b 帧保留作素材参考。替换美术时需一并检查发色蒙版、手持道具与腰线坐标。

新动作素材应先生成完整角色白底图，确认脸、双手、头发、裙摆、鲸尾和双脚都完整，再转换为项目帧。开发依赖为 Pillow 和 NumPy：

```powershell
python scripts\prepare-generated-frame.py input.jpg assets\frames\frame-ciallo.png --alternate-output assets\frames\frame-ciallo-b.png
```

脚本会从画布边缘移除白底，将角色缩放到 `438 × 495` 透明画布，并统一为底部居中的脚底锚点。`--alternate-output` 只生成无部件拆分的轻微整体摆动；正式复杂动作应使用独立绘制的完整角色帧。多帧动作在 `src/renderer/app.js` 的 `frameSequences` 中登记，运行时按顺序切换整张图片。

身份一致性检查必须包含：头顶弯曲蓝色呆毛、画面右侧的单个蓝色蝴蝶结、围裙中央 DeepSeek 蓝色鲸鱼图标。生成图缺少图标时，可用 `scripts/stamp-apron-emblem.py` 从基准帧提取并烘焙规范徽章；白底表情参考可用 `scripts/extract-reference-frame.py` 提取角色连通区域。两种处理都会生成完整 PNG，不依赖运行时 CSS 五官或道具覆盖。

All expression assets are bundled locally. The running app does not call Coze, an image-generation service, or any remote image endpoint; Coze was used only as an optional authoring tool for the checked-in PNG source art.

## 隐私与安全

- Electron 渲染进程启用 `contextIsolation` 和沙箱，关闭 Node.js 集成。
- 自定义 API 地址必须使用 HTTPS。
- 模型请求由主进程发起，API Key 不暴露给页面脚本。
- 设置保存在 Electron `userData` 目录，Key 字段为系统加密密文。
- 公共免费模型的请求会离开本机，请先阅读服务提供方条款。

## 路线图

- 增加更多手绘过渡帧，或升级为 Live2D / Spine 分层动画
- 番茄钟、待办提醒和日历彩蛋
- 多显示器边缘吸附与桌面漫步
- 自动更新与签名安装包

## 合成语音与使用范围

八句互动台词采用 [@萌音nya](https://space.bilibili.com/548945918) 的 [jingjing-voice 鲸鱼娘声音项目](https://github.com/mynya/jingjing-voice) 中的日常参考音，使用 [Breeze TTS 2](https://huggingface.co/BreezeBlue/Breeze-TTS-2) 生成。角色声音为 AI 合成。仓库只包含成品音频，不附模型和参考母带。

**互动音频仅限研究和非商业用途，不适用源码的 MIT 许可。** 转载时请保留原作者与原仓库链接，详见 [Breeze 许可](assets/voice/Breeze-LICENSE.txt) 和 [来源说明](assets/voice/NOTICE)。

## 许可

源代码使用 [MIT License](./LICENSE)。角色立绘不因源代码许可自动获得再授权；公开发布前请单独确认素材权利。
