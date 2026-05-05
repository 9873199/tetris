# 2.5D 立体俄罗斯方块

经典俄罗斯方块的变种，方块具有高度（厚度），从上方俯视视角（2.5D）展示。

---

## 项目简介

这是一个全栈开发的 2.5D 立体俄罗斯方块游戏，采用前后端分离架构：

- **前端**: Vue 3 + Canvas（2.5D 视觉效果）
- **后端**: Spring Boot + H2 数据库
- **特性**: 立体方块、高度堆叠、创新消行规则、排行榜系统

---

## 技术栈

### 前端技术
| 技术 | 版本 | 说明 |
|------|------|------|
| Vue | 3.3.4 | 前端框架 |
| Vite | 4.4.9 | 构建工具 |
| Canvas | - | 2.5D 渲染 |

### 后端技术
| 技术 | 版本 | 说明 |
|------|------|------|
| Spring Boot | 2.7.18 | 后端框架 |
| Spring Data JPA | - | 数据访问 |
| H2 Database | 2.1.214 | 内嵌数据库 |

---

## 快速开始

### 环境要求

- **JDK**: 1.8+
- **Node.js**: 14+
- **Maven**: 3.6+

### 项目结构

```
tetris/
├── tetris-backend/        # 后端项目
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/tetris/
│       └── resources/
│
├── tetris-frontend/       # 前端项目
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.js
│       ├── App.vue
│       ├── api/
│       ├── components/
│       └── game/
│
├── docs/                  # 文档目录
│   ├── 设计文档.md
│   ├── 用户手册.md
│   └── 测试报告.md
│
└── README.md
```

### 启动步骤

#### 方式一：分别启动（推荐开发时使用）

**1. 启动后端**

```bash
cd tetris-backend

# Maven 编译并运行
mvn spring-boot:run
```

后端服务将在 `http://localhost:8080` 启动

**2. 启动前端**

```bash
cd tetris-frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端服务将在 `http://localhost:3000` 启动

#### 方式二：构建后运行

**1. 构建后端**

```bash
cd tetris-backend
mvn clean package
java -jar target/tetris-backend-1.0.0.jar
```

**2. 构建前端**

```bash
cd tetris-frontend
npm run build
npm run preview
```

---

## 游戏规则

### 基本规则

1. **游戏区域**: 宽 10 格 × 高 20 格
2. **方块高度**: 每个格子高度范围 0~5（0 为空）
3. **方块形状**: 经典 7 种（I、O、T、S、Z、J、L）
4. **新方块**: 从顶部中间位置出现

### 消行规则

- **条件**: 当某一行所有格子高度 > 0 时
- **效果**: 该行所有格子高度减 1
- **连锁**: 消行后可能触发连锁消除

### 分数规则

| 单次消除行数 | 获得分数 |
|-------------|---------|
| 1 行 | 100 分 |
| 2 行 | 300 分 |
| 3 行 | 600 分 |
| 4 行 | 1000 分 |

**额外分数**:
- 加速下落 (↓): 每格 +1 分
- 快速落地 (空格): 每格 +2 分

### 等级规则

- 每消除 10 行，等级 +1
- 等级越高，下落速度越快

---

## 操作说明

### 键盘操作

| 按键 | 功能 |
|------|------|
| **←** | 向左移动 |
| **→** | 向右移动 |
| **↑** | 顺时针旋转 |
| **↓** | 加速下落 |
| **空格** | 快速落地 |
| **P** | 暂停/继续 |

### 详细说明

详见 [用户手册](docs/用户手册.md)

---

## API 接口

### 保存分数

```
POST /api/scores
Content-Type: application/json

{
  "nickname": "玩家昵称",
  "score": 1000
}
```

**响应**:
```json
{
  "success": true,
  "message": "分数保存成功",
  "data": {
    "id": 1,
    "nickname": "玩家昵称",
    "score": 1000,
    "createdAt": "2026-05-05T10:30:00"
  }
}
```

### 获取排行榜

```
GET /api/scores/top
```

**响应**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "nickname": "玩家1",
      "score": 5000,
      "createdAt": "2026-05-05T10:30:00"
    }
  ]
}
```

---

## 数据库

### H2 控制台

启动后端后，访问 H2 控制台：

- URL: `http://localhost:8080/h2-console`
- JDBC URL: `jdbc:h2:file:./data/tetrisdb`
- 用户名: `sa`
- 密码: （空）

### 数据表

**score 表**:

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| nickname | VARCHAR(50) | 昵称 |
| score | INTEGER | 分数 |
| created_at | TIMESTAMP | 创建时间 |

---

## 开发指南

### 核心算法

详见 [设计文档](docs/设计文档.md)，包含：
- 高度碰撞检测算法
- 消行算法
- 2.5D 渲染算法

### 前端开发

**游戏逻辑位置**: `tetris-frontend/src/game/tetris.js`

**主要函数**:
- `startNewGame()` - 开始新游戏
- `moveLeft()/moveRight()` - 移动
- `rotate()` - 旋转
- `softDrop()/hardDrop()` - 下落
- `togglePause()` - 暂停/继续

**状态管理**:
- `gameState` - 游戏状态（ready/playing/paused/gameover）
- `score` - 分数
- `level` - 等级
- `linesCleared` - 已消除行数

### 后端开发

**架构**: Controller → Service → Repository → Entity

**主要类**:
- `ScoreController` - REST API 控制器
- `ScoreService` - 业务逻辑服务
- `ScoreRepository` - 数据访问接口
- `Score` - JPA 实体类

---

## 测试报告

详见 [测试报告](docs/测试报告.md)

**测试统计**:
- 测试用例: 23 个
- 通过: 23 个
- 通过率: 100%

---

## 性能指标

| 指标 | 目标值 | 实际值 |
|------|--------|--------|
| 游戏帧率 | 60fps | 60fps |
| 键盘响应延迟 | < 50ms | 10-20ms |
| API 响应时间 | < 200ms | < 50ms |

---

## 常见问题

### Q1: 如何修改游戏参数？

修改 `tetris-frontend/src/game/tetris.js` 中的常量：

```javascript
const GRID_WIDTH = 10;      // 宽度
const GRID_HEIGHT = 20;      // 高度
const MAX_HEIGHT = 5;        // 最大高度
const dropInterval = 1000;   // 初始下落间隔
```

### Q2: 如何连接外部数据库？

修改 `tetris-backend/src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/tetris
spring.datasource.username=root
spring.datasource.password=your_password
spring.datasource.driverClassName=com.mysql.cj.jdbc.Driver
```

### Q3: 游戏结束后如何查看排行榜？

- 游戏结束后可点击「提交分数」保存成绩
- 主界面右侧实时显示排行榜
- 点击「查看排行榜」按钮可查看详细排行

---

## 相关文档

- [设计文档](docs/设计文档.md) - 核心算法设计说明
- [用户手册](docs/用户手册.md) - 详细操作说明
- [测试报告](docs/测试报告.md) - 测试结果报告

---

## 许可证

MIT License

---

## 联系方式

如有问题或建议，请提交 Issue。
