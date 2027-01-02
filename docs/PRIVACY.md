# Privacy

ChequePrintPH prints offline. Payee lists, preferences and alignment data are stored on the PC. Opening the website, requesting Pro and downloading updates use online services. Keep exported settings private. They are unencrypted and may include a payee list if selected.

Standard checks the current printing policy over HTTPS when online. The request does not include cheque contents, payees or a device ID. The server receives normal connection information such as the IP address and app version. The last saved policy can apply offline.

Pro derives a device ID locally from the computer’s firmware UUID. To request activation, share the device ID privately with the publisher. The app verifies your license locally.

Pro requests use GitHub sign-in through Cloudflare Workers. The private review record contains the GitHub username, account ID, request and access history. The reviewer uses these records to grant, check and revoke access. Applicants can check their own status. Revocation does not erase the review history or remove previously downloaded files. No cheque images or bank details are needed for access.

## Private support

[Open support](https://ninefivelabs.github.io/ChequePrintPH/#support)

### Access and chat history

You can chat as a guest without providing an email address. A guest chat code gives access to the conversation and any unexpired files. Keep it private. Your browser stores the session or chat code, language and read status so it can reopen the conversation and show unread replies. Clearing site data can remove that access. Save your guest code first if you want to return.

GitHub sign-in is optional. We use your GitHub account ID to recognize your conversation and include your GitHub username in support notifications when you send a signed-in message. Email verification sign-in has been retired. If you still have an active email session, use **Chat code → Get recovery code** before signing out or letting the session expire.

### Messages and files

Cloudflare Workers handles requests. We use Cloudflare D1 for chat and session records and Workers KV for files. We use a daily identifier derived from the connection IP address to limit abuse. Messages, attachments, interface language and sign-in method pass through a Google Apps Script and Gmail relay to the support mailbox in Outlook. Staff replies and supported attachments return to the chat through this relay.

- Chat history is available for up to **30 days**. Sign-in sessions also last up to **30 days**. Expired records are cleared during scheduled synchronization.
- Each message can include one JPG, PNG, WebP or PDF up to **2 MB** (2,000,000 bytes). Images load for thumbnail display when in view. Chat files expire **7 days after upload**. The accompanying text can remain until its own expiry.
- Email copies, including attachments, are stored separately. Chat expiry does not delete those copies or files saved on a device.

### What to share

Use sample data. Cover private details in screenshots and check file metadata before sending. Do not send real cheques, bank details, payee lists, passwords, verification or activation codes, license files or chat codes. For questions about your data, use the private support link above. GitHub Issues are public.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/readme/zh-section-dark.svg"><img src="https://raw.githubusercontent.com/NineFiveLabs/ChequePrintPH/main/assets/readme/zh-section.svg" alt="" width="100%"></picture></p>

# 隐私说明

软件离线打印，收款人名单、偏好及校准保存在本机。访问官网、申请 Pro 和下载更新涉及网络服务。备份未加密，选择导出收款人时会包含名单，请妥善保管。

标准版联网时会通过 HTTPS 查询当前打印规则。请求不包含支票内容、收款人或机器码。服务器会收到 IP 地址、软件版本等常规连接信息。离线时可沿用本机保存的规则。

Pro 在本机根据固件 UUID 生成机器码。申请激活时，请将机器码私下提供给发布者。软件在本地验证授权。

Pro 申请通过 Cloudflare Workers 使用 GitHub 登录。私密审核记录包括 GitHub 用户名、账号 ID、申请及授权历史，用于审核、核对和撤销权限。申请人可查询自己的记录。撤销授权不会自动删除审核记录或已下载的文件。申请无需提供支票图片或银行资料。

## 私密客服

[打开客服](https://ninefivelabs.github.io/ChequePrintPH/zh/#support)

### 身份与聊天记录

游客无需提供邮箱即可咨询。持有聊天码的人可以查看对应会话及未过期的附件，请勿分享。浏览器会保存会话凭据或聊天码、语言和已读状态，用于恢复聊天和显示未读提醒。清除网站数据可能导致无法返回原会话。如需保留，请先保存游客聊天码。

GitHub 登录为可选项。我们使用 GitHub 账号 ID 识别会话，登录后发消息时，客服通知中会包含你的 GitHub 用户名。邮箱验证码登录已停用。若旧邮箱会话仍有效，请在退出或过期前选择 **会话码 → 生成恢复码**，并妥善保存。

### 消息与附件

客服请求由 Cloudflare Workers 处理。聊天及会话记录存放在 Cloudflare D1，附件存放在 Workers KV。系统使用根据连接 IP 地址生成的每日标识限制滥用。消息、附件、界面语言及登录方式经 Google Apps Script 和 Gmail 中转至 Outlook 客服邮箱，客服回复及支持的附件也通过该渠道返回聊天窗口。

- 聊天记录最多可查看 **30 天**，登录会话有效期也最长为 **30 天**。系统在定时同步时清理过期记录。
- 每条消息可附一个 JPG、PNG、WebP 或 PDF 文件，最大 **2 MB**（2,000,000 字节）。图片进入可视区域时会加载缩略图。聊天附件在上传 **7 天后**过期，随附文字可保留至自身到期。
- 邮件及其中的附件副本单独保存。聊天记录或附件到期不会删除邮件副本或已下载到设备的文件。

### 提交资料前

请使用示例数据，发送前遮挡截图中的个人信息并检查文件元数据。请勿发送真实支票、银行资料、收款人名单、密码、验证码、激活码、授权文件或聊天码。如需咨询个人资料的处理，请使用上方私密客服入口。GitHub Issues 是公开的。
