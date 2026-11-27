from pathlib import Path
import re,html,zipfile
p=Path('outputs/行走异度-隐私政策-手机新版.html');s=p.read_text(encoding='utf-8')
body=s[s.index('<body'):];body=re.sub(r'<(script|style)\b[^>]*>.*?</\1>','',body,flags=re.S)
body=re.sub(r'</(?:p|h1|h2|li|section|header|footer)>','\n\n',body)
plain=html.unescape(re.sub('<[^>]+>','',body))
Path('outputs/行走异度-隐私政策-可复制全文.txt').write_text(plain,encoding='utf-8-sig')
guide='''手机版 0.1.3 审核材料说明

AI 声明：当前游戏不向玩家提供 AI 生成或合成功能。请在对应问题选择“不提供”。预先使用 AI 制作图片与游戏内提供生成工具是两件不同的事。已有 AI 图片声明继续保留。
截图：行走异度-手机版AI标识证明.png，来自手机版网页实际渲染的 844×390 触屏模拟视口，不是真机截图。需要真机材料时请安装 APK，切换中文，在主菜单自行截图，不要修改截图内容。

隐私政策：现有 chatgpt.site 地址在本次本机检查返回 HTTP 200，Sites 状态为 active/public；未验证审核网络的可达性，不能视为修复完成。
可发布文件 index.html 和可复制全文与新版手机内嵌政策一致。

省事方案：
1. 先在 TapTap 工单咨询是否接受“任何人可查看、无需登录”的公开文档链接。
2. 若明确接受，选择你能登录的国内在线文档服务，新建《行走异度隐私政策》，粘贴可复制全文，开启公开只读分享。不要开启编辑权限。
3. 从退出账号的无痕浏览器、国内手机移动网络打开链接，确认无需登录、申请权限或下载客户端，即可阅读完整正文。做不到就不要提交该链接。
4. 把通过测试的 HTTPS 阅读链接填到隐私政策栏。不要填文件下载链接、编辑链接或本地路径。
公开文档能否作为政策载体以 TapTap 回复为准；TapTap 官方规则明确不接受用 TapTap 论坛帖承载隐私政策。

长期方案：购买自有域名并使用静态网站托管，上传本包 index.html，配置 HTTPS。国内节点按服务商要求办理备案。腾讯云 CloudBase 官方说明默认域名只适用于开发测试，正式浏览器访问需要自定义域名，因此不能把默认测试地址当作长期解决方案。
参考：https://docs.cloudbase.net/service/introduce
参考：https://developer.taptap.cn/docs/store/release/policy/policy-guide/

可复制的工单内容：
您好，《行走异度》因隐私政策链接无法打开被退回。当前链接为公开 HTTPS 页面，在我所在网络可访问，但无法确认审核网络的访问情况。请问是否接受国内在线文档平台提供的免登录公开只读链接？若不接受，请告知可接受的承载形式。另外本游戏仅使用开发阶段预先生成的 AI 图片，不向玩家提供 AI 合成或生成功能；我将相应申报修改为“不提供”，并保留游戏内的 AI 图片标识。
'''
Path('outputs/手机版审核-操作建议.txt').write_text(guide,encoding='utf-8-sig')
with zipfile.ZipFile('outputs/隐私政策-发布材料-20261027.zip','w',zipfile.ZIP_DEFLATED) as z:
 z.write(p,'index.html');z.write('outputs/行走异度-隐私政策-可复制全文.txt','政策全文.txt');z.write('outputs/手机版审核-操作建议.txt','操作建议.txt')
