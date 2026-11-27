from pathlib import Path
from html import escape
import json,zipfile
sections=[
('我们如何收集和使用信息',[
'当前版本无需注册或登录，不提供账号、实名认证、充值支付、在线聊天、排行榜、广告或云存档功能。我们不会通过本游戏主动收集或上传您的姓名、手机号、身份证件信息、精确位置、通讯录、照片、录音、支付信息、设备唯一标识符（如 IMEI、IMSI、Android ID、OAID）或广告标识符。',
'为提供离线游戏功能，游戏会在您的设备本地保存战役进度、卡组与收藏、教程完成状态，以及语言、音效、音量、动态效果等偏好和界面设置。游戏运行期间还会在本地处理战斗状态与操作记录，用于展示战斗过程、执行规则和恢复已有的存档。上述游戏数据不会由本游戏上传给开发者。',
'为适配画面和操作，运行组件会在本地使用屏幕尺寸、方向、安全区域、触摸输入及图形运行环境等信息；这些信息用于本机显示和运行，不用于广告画像或追踪，也不会由本游戏发送给开发者。运行异常可能产生设备本地诊断日志，本游戏不自动上传这些日志。',
'如果您主动通过电子邮件联系我们，我们会收到您的发件邮箱地址、邮件内容，以及您自行提供的截图、日志或其他附件。我们仅在回应咨询、处理问题及履行个人信息权利请求所必需的范围内使用这些信息，不用于广告营销。请勿发送身份证件、密码、支付信息或与问题无关的他人个人信息。您不发送邮件也能正常使用离线游戏。',
'设备权限：当前 Android 0.1.1 发行安装包未声明 INTERNET 网络权限，不申请相机、麦克风、定位、通讯录、电话、短信、照片或共享存储空间访问等敏感权限。游戏在自身应用存储空间保存数据，无需您授予共享文件访问权限。']),
('我们如何保存信息',[
'游戏存档与偏好保存在您当前设备的应用数据空间；使用离线网页版时，则保存在当前浏览器的本地存储中。游戏不设置云端玩家数据库，不提供开发者远程查看存档或云端恢复功能。应用与浏览器中的存档相互独立。',
'本地存档和偏好会保留到被后续操作覆盖、被您清除、卸载应用后被系统删除，或被操作系统／浏览器清理为止。应用更新通常保留原有数据，但请勿将其视为备份。清除全部应用数据或浏览器站点数据会同时重置教程状态、偏好和战役存档。',
'您主动发送的反馈邮件保存在开发者用于处理反馈的邮箱中，仅保留至相关问题和必要的后续处理完成。处理目的实现或不再必要时，我们会删除相关个人信息；如法律规定要求继续保存，或为处理尚未解决的争议确有必要，则在所需最短期限内限制使用并继续保护，到期后删除。',
'本游戏不通过后台服务上传或跨境传输您的本地游戏数据。反馈邮件的发送、接收和存储由您使用的邮件服务与开发者的 QQ 邮箱服务共同完成，其基础设施及存储安排适用相应邮件服务的规则。我们不承诺将您主动发送的邮件固定存放在某一地域；如我们的后续处理涉及依法受规制的个人信息出境，会先履行适用的告知及其他法定义务。']),
('Cookies 和本地存储',[
'本游戏不使用广告追踪 Cookie 或跨站追踪技术，不通过 Cookie 向您推荐商品或推送广告。',
'游戏使用浏览器或 Android System WebView 的本地存储技术（localStorage），保存前述游戏进度和偏好。这些记录服务于本机离线游玩，不作为网络广告或跨应用追踪标识。拒绝或清除本地存储可能导致无法保存进度或偏好。']),
('信息的共享 转让与公开披露',[
'我们不会出售您的个人信息，也不会将您主动发送的反馈用于广告、营销或画像。当前游戏不向广告商、统计分析商或其他游戏服务商提供本地存档及操作数据。',
'反馈邮件的收发与存储需要邮件服务商提供服务。除处理反馈所必需的邮件服务外，我们不会将您的反馈内容提供给其他第三方，除非已取得适用的授权同意，或法律法规、司法及有权机关的合法要求另有规定；相关处理以必要范围为限。',
'如果未来发生涉及个人信息的业务转让，我们会依法告知接收方的名称或姓名及联系方式，并要求接收方继续履行相应保护义务；接收方改变处理目的或方式的，应依法重新取得同意。我们不会因您使用本游戏而公开您的反馈邮件或个人信息。']),
('第三方组件与外部服务',[
'当前 Android 版本使用 Godot 4.7、Android System WebView 以及 Android 平台支持组件提供本地画面、输入、音频和页面运行能力。Android 安装包内的游戏页面随包提供；WebView 使用的本地页面地址由应用拦截并读取安装包资源，不代表访问远程游戏服务器。',
'当前游戏未接入广告、用户统计、第三方登录、支付、推送、云存档或自动崩溃上报 SDK，也未接入 TapTap 登录或统计 SDK。上述本地运行组件不用于向开发者上传玩家个人信息。',
'您在 TapTap 或其他平台下载、评论、登录平台账号，或使用操作系统／WebView 自身的更新、诊断服务时，相应服务提供者的处理活动由其自身规则说明；这些活动与本游戏自行收集数据的行为不同。请同时查看相应平台的隐私政策。',
'本隐私政策网页本身不包含统计脚本、广告、第三方字体或信息提交表单。通过互联网访问此网页涉及浏览器与网页托管服务之间的连接；托管服务可能为传输页面与安全运行处理 IP 地址、请求时间和浏览器请求信息。此类网页访问不等同于游戏上传存档。开发者如启用额外访问统计或其他信息处理，会先补充说明。']),
('我们如何保护信息',[
'我们通过离线运行、避免申请不必要的设备权限、不接入广告及统计服务、将存档留在本机等方式减少信息暴露。Android 版禁止 WebView 直接访问任意本地文件或内容提供器，并拦截非游戏页面请求。',
'对于您主动发送的反馈，我们将限制其使用范围，避免不必要的复制和公开。请您妥善保护设备和邮箱，提交截图或日志前检查并遮盖无关个人信息。',
'我们不会保证任何系统绝对安全。如发生涉及我们所处理个人信息的安全事件，我们会依法采取补救措施，并按要求通知受影响用户和有关主管部门。']),
('您如何管理信息和行使权利',[
'查看和修改：您可以在游戏内查看当前战役、卡组与收藏，并在设置中更改语言、音效等偏好。对于您主动发送给我们的个人信息，可以通过联系邮箱申请查阅、复制、更正、补充或要求解释处理规则。',
'删除本地数据：Android 设备通常可通过“系统设置 → 应用 → Worldwalker／行走异度 → 存储 → 清除数据”操作，具体名称以设备为准；卸载应用通常也会删除其应用数据。清除缓存不等于清除全部存档。离线网页版可通过浏览器提供的站点数据／本地存储清理功能删除数据。开发者不能远程替您删除或恢复只存放在您设备中的存档。',
'删除反馈和撤回同意：您可通过联系邮箱申请删除曾主动提供的信息，或撤回相应授权。撤回不影响此前合法处理的效力，也不会影响无需该信息的离线游戏功能；但可能使我们无法继续处理依赖该信息的反馈。依法仍需保存的信息，将限制在必要范围内处理。',
'账号注销：当前版本没有游戏账号，不存在需要注销的游戏账户。下载平台的账号注销请通过相应平台办理。',
'请求处理：请发送至 3063900835@qq.com，说明请求事项。我们一般将在十五个工作日内回复；仅在核验请求确有必要时要求最少的相关信息，不要求您为普通咨询提交身份证件。对依法不能处理的请求，我们会说明理由。您也可依法向有权监管部门投诉，或寻求其他法定救济。']),
('未成年人信息保护',[
'未成年人应在父母或其他监护人指导下阅读本政策。当前版本没有收集年龄、身份信息或实施身份核验的功能；这仅说明当前功能，不表示免除任何适用的未成年人保护义务。',
'我们不主动要求不满十四周岁的未成年人提供个人信息。如需通过邮件反馈，请由监护人代为联系，避免提供儿童身份、学校、住址等无关信息。如发现未经监护人同意而收到此类个人信息，我们将尽快采取删除等适当措施。监护人可通过本政策邮箱提出相关请求。',
'如未来新增涉及不满十四周岁未成年人个人信息处理的功能，我们会在处理前依法取得监护人同意，并制定相应专门规则。']),
('本政策如何更新',[
'如果游戏增加账号、联网、广告、支付、统计 SDK 或其他改变个人信息处理方式的功能，我们会先更新本政策，并在需要时提供显著提示、履行适用的告知和同意程序。',
'更新后的政策会注明更新日期。我们不会仅以您继续使用游戏为由，视为您对新增或实质变更的个人信息处理作出了所需同意。您可通过联系邮箱了解与您使用版本有关的历史政策。']),
('如何联系我们',[
'开发者及运营者：陈宋豪（个人开发者）。',
'游戏名称：行走异度（Worldwalker）。',
'隐私及反馈联系邮箱：3063900835@qq.com。',
'如您对本政策、个人信息处理或权利请求有疑问，请通过上述邮箱联系。建议在邮件主题中注明“行走异度 隐私问题”，便于识别和处理。'])]
intro='《行走异度》由个人开发者陈宋豪开发和提供。本政策说明当前离线试玩版本中的信息处理方式，适用于 Android 0.1.1（包名 com.worldwalker.mobile）及对应离线网页玩家版。本文中的“我们”指开发者陈宋豪。'
summary='游戏无需注册，存档与设置保存在本机，不由游戏上传给开发者。您主动发邮件反馈时，我们会收到邮箱地址、内容及您自行提交的附件，并仅用于处理相关事项。'
css='''*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#f5f3ed;color:#272a26;font:16px/1.9 system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}a{color:#305a49;text-underline-offset:4px;overflow-wrap:anywhere}a:focus-visible{outline:3px solid #8a744d;outline-offset:3px}.wrap{max-width:900px;margin:auto;padding:48px 26px 60px}.brand{font-size:12px;letter-spacing:.22em;color:#686957;margin:0 0 12px}h1{font-size:clamp(27px,5vw,40px);line-height:1.35;margin:0 0 16px;color:#293e33}h2{font-size:22px;line-height:1.5;margin:0 0 16px}p{margin:0 0 16px;overflow-wrap:anywhere}.meta{color:#63665f;font-size:14px}.summary{padding:22px 24px;background:#e8ece2;border-left:4px solid #5d725d;margin:26px 0}.summary strong{display:block;margin-bottom:8px}nav{padding:22px 26px;background:white;border:1px solid #dddcd4;border-radius:8px;margin:28px 0}nav ol{columns:2;padding-left:22px;margin:10px 0 0;column-gap:32px}nav li{break-inside:avoid;margin:5px 0}section{padding:26px 0 12px;border-top:1px solid #d8d8cd;scroll-margin-top:20px}footer{font-size:14px;color:#63665f;margin-top:30px} @media(max-width:600px){.wrap{padding:28px 20px 40px}nav ol{columns:1}h2{font-size:20px}.summary{padding:18px}}@media print{body{background:white;font-size:11pt}.wrap{padding:0;max-width:none}nav{display:none}h2{break-after:avoid}p{orphans:3;widows:3}a{color:inherit}}'''
def fmt(s):return escape(s).replace('3063900835@qq.com','<a href="mailto:3063900835@qq.com">3063900835@qq.com</a>')
nav=''.join(f'<li><a href="#section-{i}">{escape(title)}</a></li>' for i,(title,_) in enumerate(sections,1))
body=''.join(f'<section id="section-{i}" aria-labelledby="heading-{i}"><h2 id="heading-{i}">{i}. {escape(title)}</h2>'+''.join('<p>'+fmt(s)+'</p>' for s in paras)+'</section>' for i,(title,paras) in enumerate(sections,1))
html=f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="行走异度 Worldwalker 离线试玩版隐私政策，说明本地存档、权限、反馈邮件和用户权利。"><title>行走异度隐私政策</title><style>{css}</style></head><body><main class="wrap"><header><p class="brand">WORLDWALKER · 行走异度</p><h1>行走异度隐私政策</h1><p class="meta">更新日期：2026 年 10 月 25 日<br>生效日期：2026 年 10 月 25 日<br>适用版本：Android 0.1.1 及对应离线网页玩家版</p><p>{fmt(intro)}</p><aside class="summary"><strong>温馨提示</strong>{fmt(summary)}</aside><p>请阅读以下说明，了解信息的使用、保存及管理方式。本政策不要求您为离线游玩提交个人身份信息。</p></header><nav aria-label="政策目录"><strong>目录</strong><ol>{nav}</ol></nav>{body}<footer><p>本政策联系邮箱：<a href="mailto:3063900835@qq.com">3063900835@qq.com</a>　·　<a href="#">返回顶部</a></p></footer></main></body></html>'''
out=Path('outputs/行走异度-隐私政策网页');(out/'index.html').write_text(html,encoding='utf-8')
text='行走异度隐私政策\n更新日期和生效日期：2026年10月25日\n适用版本：Android 0.1.1 及对应离线网页玩家版\n\n'+intro+'\n\n温馨提示\n'+summary+'\n\n'+'\n\n'.join(str(i)+'. '+title+'\n\n'+'\n\n'.join(paras) for i,(title,paras) in enumerate(sections,1))
Path('outputs/行走异度-隐私政策.txt').write_text(text,encoding='utf-8')
Path('work/privacy-policy/content.json').write_text(json.dumps({'intro':intro,'summary':summary,'sections':sections},ensure_ascii=False,indent=2),encoding='utf-8')
print('Created policy HTML and editable text')
