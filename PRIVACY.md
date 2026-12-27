# Privacy · 隐私说明

ChequePrintPH prints offline. Payee lists, preferences and alignment data are stored on the PC. Opening the website, requesting Pro and downloading updates use online services. Keep exported settings private. They are unencrypted and may include a payee list if selected.

软件离线打印，收款人名单、偏好及校准保存在本机。访问官网、申请 Pro 和下载更新涉及网络服务。备份未加密，选择导出收款人时会包含名单，请妥善保管。

Standard checks the current printing policy over HTTPS when online. The request does not include cheque contents, payees or a device ID. The server receives normal connection information such as the IP address and app version. The last saved policy can apply offline.

标准版联网时会通过 HTTPS 查询当前打印规则。请求不包含支票内容、收款人或机器码。服务器会收到 IP 地址、软件版本等常规连接信息。离线时可沿用本机保存的规则。

Pro derives a device ID locally from the computer’s firmware UUID. To request activation, share the device ID privately with the publisher. The app verifies your license locally.

Pro 在本机根据固件 UUID 生成机器码。申请激活时，请将机器码私下提供给发布者。软件在本地验证授权。

Pro requests use GitHub sign-in through Cloudflare Workers. The private review record contains the GitHub username, account ID, request and access history. The reviewer uses these records to grant, check and revoke access. Applicants can check their own status. Revocation does not erase the review history or remove previously downloaded files. No cheque images or bank details are needed for access.

Pro 申请通过 Cloudflare Workers 使用 GitHub 登录。私密审核记录包括 GitHub 用户名、账号 ID、申请及授权历史，用于审核、核对和撤销权限。申请人可查询自己的记录。撤销授权不会自动删除审核记录或已下载的文件。申请无需提供支票图片或银行资料。

Do not post personal information in public issues. For a private records enquiry, use your existing private contact with the publisher if available.

请勿在公开 Issue 中发布个人资料。涉及个人记录的咨询，如已有与发布者的私密沟通渠道，请沿用该渠道。
