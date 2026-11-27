行走异度 / Worldwalker — Windows 玩家版 0.1.1-pc

使用方法
1. 将整个 ZIP 解压到一个文件夹。
2. 双击 Worldwalker.exe。请保留同目录下的 Worldwalker.pck 和 godot_wry.dll。
3. 首次启动默认英文，点击 START 进入教程；设置中可切换中文。
4. F11 或设置中的全屏按钮切换全屏。主菜单“退出”会关闭程序。

系统要求
Windows 10/11 64 位，支持 OpenGL 3.3 的显卡，以及 Microsoft Edge WebView2 Runtime。
不需要安装 Godot、Node.js 或启动网页服务器。
如电脑缺少 WebView2，请从微软官方网站安装 Evergreen Runtime：
https://developer.microsoft.com/microsoft-edge/webview2/
本发行包未附带 WebView2 运行库，也未进行数字签名。

版本内容
使用 Godot 4.7 + Godot WRY 1.0.2 内嵌现有网页版，保留网页的桌面布局、操作、卡牌规则、教程、战役与中英文。
默认回合 30 秒、对局 300 秒、魔剑士部署 30 秒。
这不是重新编写规则的原生 Godot 版；网页内容与当前玩家版一致，仅增加退出、全屏和失焦暂停的桌面桥接。

存档
设置和游戏数据保存在当前 Windows 用户的 %APPDATA%/Worldwalker-PC/ 中。
与浏览器和安卓版本分开保存。压缩包不含开发者的测试存档。

验证范围
已在本机实际 Godot WebView2 窗口中通过完整教程、拖牌、部署、回合末除外、怪物阻挡、直接攻击、战役入口和语言切换测试。
已验证独立导出的 EXE 能启动、首次进入教程、退出及跨进程保存设置。
未对所有 Windows 电脑和 DPI 配置进行实机验证。

开源组件
Godot: https://godotengine.org/license/
Godot WRY: https://github.com/doceazedo/godot_wry
随包附有对应许可证。游戏图片由 AI 生成，仅供参考。

开发：Godot 4.7 导入 project.godot，安装对应 Windows 导出模板后导出 Windows Desktop。web/index.html 已包含桌面桥接。
