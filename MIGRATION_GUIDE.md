# ⚠️ 情况 B (报错补救)：如果你看到错误 "input file appears to be a text format dump"
# 说明你下载的是纯文本 SQL 文件。请改用以下命令：
psql -U postgres -d postgres -f /tmp/backup.dump
```

### 4. 这里的关键注意事项 (必读)

在执行恢复命令时，屏幕上会疯狂滚动大量红色报错，**请务必保持冷静，这是正常现象**。

**请忽略以下类型的错误：**
*   `ERROR: role "anon" already exists`
*   `ERROR: role "authenticated" already exists`
*   `ERROR: role "service_role" already exists`
*   `ERROR: "..." is a reserved role, only superusers can modify it`
*   `error: invalid command \restrict`

**原因解析：**
备份文件试图创建 Supabase 的核心系统角色，但你自建的容器里**已经预置了这些角色**。数据库会报错并跳过这些冲突，继续执行后面的建表和数据插入操作。

只要脚本运行到了最后（例如显示类似 `psql:/tmp/backup.dump:8204...` 的行），通常意味着数据部分已经执行完毕。

### 5. 验证与收尾

1.  打开你自建的 **Supabase Studio** (通常是 `http://你的IP:3000`)。
2.  进入 **Table Editor**。
3.  检查你的业务表（如 `profiles`, `readings`）是否出现，且数据完好。
4.  **如果表都在，数据也在，恭喜你！迁移成功！**

接下来请继续进行 **第四阶段：修改 Vercel 环境变量**。