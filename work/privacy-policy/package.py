from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
out=Path('outputs');page=out/'行走异度-隐私政策网页'
notes='''行走异度隐私政策网页 发布说明

成品：index.html。可直接双击预览，所有样式已内嵌，无须安装依赖。
正文的可编辑文字版本见 行走异度-隐私政策.txt。

发布：将 index.html 放在你选择的静态网站托管目录中，例如站点根目录或 privacy/ 子目录，使用公开的 HTTPS 页面地址填写平台的隐私政策链接。用退出账号的浏览器或无痕窗口检查，无需登录就能打开全文。不要填写电脑路径、localhost 地址、Word 下载地址或需要登录的私密预览链接。

当前文件尚未发布到公网，因此本文件夹不等于平台需要的公开链接。
页面会公开陈宋豪及 3063900835@qq.com，这是你提供的政策主体及联系邮箱。
正式发布前确认所选托管平台对访问日志、Cookie、分析功能和存储地点的处理；如启用额外统计，需相应补充网页访问说明。发布后需保留稳定地址，游戏数据处理改变时同步更新政策。

适用范围：当前 com.worldwalker.mobile 0.1.1 安卓发行包及对应离线网页玩家版。若平台二次打包加入 SDK、登录、实名认证或统计功能，需重新核对并更新，不能直接沿用“不接入”的描述。

按平台模板保留十个主题，但做了事实化改写：删除不存在的注册登录、身份核验、支付、广告、关联公司和公司注册地址条款；没有虚构用户协议、同意弹窗或账号注销入口；补充离线存档、邮件反馈、系统 WebView 和删除本地数据说明。没有公开身份证号码或家庭住址。

本次未修改游戏，也未在 APK 内加入政策入口或同意弹窗。提交平台前还应按平台要求核对应用内展示方式。隐私政策说明不等于完成所有上架、实名或未成年人保护要求，也不能保证通过平台审核。
'''
(out/'隐私政策发布说明.txt').write_text(notes,encoding='utf-8')
with ZipFile(out/'行走异度-隐私政策-可发布网页.zip','w',ZIP_DEFLATED) as z:z.write(page/'index.html','index.html')
audit='''依据与核对记录 2026-10-25
模板：C:/Users/30639/Downloads/privacy-policy-template.docx（只读提取正文；未修改原文件）。
用户提供主体：陈宋豪；联系邮箱：3063900835@qq.com。
Android 0.1.1：aapt dump permissions 仅输出包名 com.worldwalker.mobile，无 uses-permission；WebView 请求在 WorldwalkerWeb.java 拦截并读取 APK assets/web/index.html，非匹配请求返回空内容。
源码：player/menu.js、本地存储适配、adventure/adventure.js、combat-fx.js。实际数据涵盖进度、教程、偏好及配置。针对维护的 player/dist/adventure JavaScript 搜索 fetch、XMLHttpRequest、sendBeacon、WebSocket、定位、麦克风 API、document.cookie 未发现调用。
本次是源码与安装包静态核对，不是 Android 真机抓包或全量安全审计。
法律核对：个人信息保护法第17条（告知）、第19条（最短保存期限）、第31条（儿童信息）、第44至50条（用户权利）。
https://www.cac.gov.cn/2021-08/20/c_1631050028355286.htm
https://www.miit.gov.cn/jgsj/zfs/fl/art/2022/art_515a4b20c12f430eab54bb4f56d89f56.html
审阅重点：未承诺未实现的数据加密、无条件绝对安全、境内固定存储或自动化客服。15个工作日回复沿用用户提供模板；实际需开发者履行。网站托管尚未选择，未公开发布。
'''
Path('work/privacy-policy/audit.txt').write_text(audit,encoding='utf-8')
print('Release-ready static page ZIP created')
