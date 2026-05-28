# 闪电商城 — 技术架构文档

## 目录

1. [项目概述](#1-项目概述)
2. [系统架构](#2-系统架构)
3. [技术栈](#3-技术栈)
4. [模块结构](#4-模块结构)
5. [数据库设计](#5-数据库设计)
6. [REST API 接口](#6-rest-api-接口)
7. [安全认证流程（JWT SSO）](#7-安全认证流程jwt-sso)
8. [秒杀流程（Seckill）](#8-秒杀流程seckill)
9. [部署与构建](#9-部署与构建)
10. [前端架构](#10-前端架构)

---

## 1. 项目概述

全容器化的微商城系统，前端 React + 后端 Spring Boot 3.4，集成 PostgreSQL、Redis、Kafka，
支持 JWT SSO 单点登录和分布式秒杀下单。

- **项目路径**: `/Users/qiyihao/code/mall/`
- **前端地址**: `http://localhost:3000`
- **后端 API**: `http://localhost:8080`
- **测试账号**: `admin` / `admin123`（管理员）、`test` / `test123`（普通用户）

## 2. 系统架构

```
┌──────────────────────────────────────────────────────────────────┐
│                        mall-frontend                             │
│                  React 19 (Vite + TypeScript)                     │
│                      nginx:80 (反向代理)                           │
│  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐    │
│  │ 登录页  │  │ 商品页  │  │ 购物车  │  │ 订单页  │  │ 管理页  │   │
│  └────────┘  └────────┘  └────────┘  └────────┘  └────────┘    │
│         AuthCtx (JWT 存 localStorage，自动注入请求头)              │
└───────────────────────┬─────────────────────────────────────────┘
                        │ HTTP /api/* (Authorization: Bearer <token>)
                        │ nginx proxy_pass → mall-backend:8080
                        ▼
┌─────────────────────── mall-backend ─────────────────────────────┐
│               Spring Boot 3.4.1 / Java 21 / Virtual Threads       │
│                                                                   │
│  ┌─── api 模块 ────────────────────────────────────────────────┐  │
│  │  AuthController   MallController   CartController            │  │
│  │  GlobalExceptionHandler                                      │  │
│  │  DTO: ApiResponse<T>, AuthRequest, ProductRequest,           │  │
│  │        SeckillRequest, CartItemResponse                      │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                            │                                       │
│  ┌─── core 模块 ───────────────────────────────────────────────┐  │
│  │  UserService    SeckillService    CartService                │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                            │                                       │
│  ┌─── infra 模块 ──────────────────────────────────────────────┐  │
│  │  实体: User / Product / Order / CartItem                     │  │
│  │  Repository (Spring Data JPA)                                │  │
│  │  安全: JwtTokenProvider, JwtAuthFilter, SecurityConfig        │  │
│  │  配置: RedissonConfig, KafkaConfig                            │  │
│  │  Kafka: OrderEventProducer                                   │  │
│  │  初始化: DataInitializer（默认账户 + 种子商品）                │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                    │                               │
│          ┌─────────────────────────┼─────────────────────┐         │
│          ▼                         ▼                      ▼        │
│   PostgreSQL 16              Redis 7                 Kafka 7.6    │
│   (JPA/Hibernate)      (Redisson 分布式锁)      (订单事件)        │
└───────────────────────────────────────────────────────────────────┘
```

### 依赖启动顺序

```
postgres ──► redis ──► zookeeper ──► kafka ──► mall-backend ──► mall-frontend
  (healthy)    (healthy)    (healthy)    (healthy)    (healthy)      (running)
```

所有服务运行在 `mall-net` bridge 网络，PostgreSQL/Redis 数据挂载命名卷持久化。

---

## 3. 技术栈

| 组件 | 技术 | 版本 |
|------|------|------|
| JVM | Eclipse Temurin JDK | 21 |
| 后端框架 | Spring Boot | 3.4.1 |
| 构建工具 | Apache Maven | 3.9.x |
| 数据库 | PostgreSQL (Alpine) | 16 |
| 缓存/分布式锁 | Redis (Alpine) | 7 |
| Redis 客户端 | Redisson | 3.37.0 |
| 消息队列 | Confluent Kafka | 7.6.0 |
| ZooKeeper | Confluent CP ZooKeeper | 7.6.0 |
| JWT | jjwt (io.jsonwebtoken) | 0.12.6 |
| ORM | Hibernate (Spring Data JPA) | Boot 管理 |
| 虚拟线程 | `spring.threads.virtual.enabled: true` | — |
| 前端框架 | React (Vite + TypeScript) | 19 |
| 前端服务器 | nginx (Alpine) | latest |
| 容器编排 | Docker Compose | V2 |

---

## 4. 模块结构

### 4.1 Maven 模块依赖

```
mall-backend (pom): 父 POM，统一管理依赖版本
  ├── mall-api (jar): Spring Boot 启动类 + 控制器 + DTO + 异常处理
  │     └─ 依赖: mall-core
  ├── mall-core (jar): 业务服务层
  │     └─ 依赖: mall-infra
  └── mall-infra (jar): 实体/仓库/安全/配置/Kafka/数据初始化
        └─ 外部依赖: Spring Data JPA, Redisson, jjwt, Spring Kafka
```

### 4.2 各模块职责

| 模块 | 关键类 | 职责 |
|------|--------|------|
| `api` | `MallApplication` | Spring Boot 入口 |
| `api` | `AuthController` | 注册/登录/验证 API |
| `api` | `MallController` | 商品列表/秒杀/订单 API |
| `api` | `CartController` | 购物车增删改查 API |
| `api` | `GlobalExceptionHandler` | 全局异常 → `ApiResponse.fail()` |
| `api` | `ApiResponse<T>` | 统一 JSON 响应 record |
| `core` | `UserService` | 注册/登录/JWT 生成 |
| `core` | `SeckillService` | Redisson 锁 + 扣库存 + 下单 + Kafka 事件 |
| `core` | `CartService` | 购物车 CRUD |
| `infra` | `User/Product/Order/CartItem` | JPA Entity |
| `infra` | `XxxRepository` | JPA Repository |
| `infra` | `JwtTokenProvider` | JWT 签发/解析/校验 |
| `infra` | `JwtAuthFilter` | OncePerRequestFilter，提取 Bearer token 并设置 SecurityContext |
| `infra` | `SecurityConfig` | 安全过滤链 + CORS + 密码编码器 |
| `infra` | `RedissonConfig` | Redisson 客户端 Bean |
| `infra` | `KafkaConfig` | Kafka Topic Bean |
| `infra` | `OrderEventProducer` | 发送订单创建事件到 Kafka |
| `infra` | `DataInitializer` | CommandLineRunner，首次启动创建默认用户和商品 |

---

## 5. 数据库设计

JPA `ddl-auto: update` 自动建表/迁移。所有主键为 BIGINT AUTO_INCREMENT。

### 5.1 `users` 表

| 列名 | 类型 | 约束 |
|------|------|------|
| `id` | BIGINT | PK |
| `username` | VARCHAR(50) | NOT NULL, UNIQUE |
| `password` | VARCHAR(255) | NOT NULL（BCrypt 哈希） |
| `email` | VARCHAR(100) | NOT NULL, UNIQUE |
| `role` | VARCHAR(20) | NOT NULL, DEFAULT `'USER'` |

### 5.2 `products` 表

| 列名 | 类型 | 约束 |
|------|------|------|
| `id` | BIGINT | PK |
| `name` | VARCHAR(255) | NOT NULL |
| `price` | DECIMAL | NOT NULL |
| `stock` | INTEGER | NOT NULL |

### 5.3 `orders` 表

| 列名 | 类型 | 约束 |
|------|------|------|
| `id` | BIGINT | PK |
| `product_id` | BIGINT | NOT NULL |
| `user_id` | BIGINT | NOT NULL |
| `amount` | DECIMAL | NOT NULL |
| `quantity` | INTEGER | NOT NULL |
| `status` | VARCHAR(255) | NOT NULL（如 `CREATED`） |
| `created_at` | TIMESTAMP WITH TIME ZONE | NOT NULL, @PrePersist |

### 5.4 `cart_items` 表

| 列名 | 类型 | 约束 |
|------|------|------|
| `id` | BIGINT | PK |
| `user_id` | BIGINT | NOT NULL |
| `product_id` | BIGINT | NOT NULL |
| `quantity` | INTEGER | NOT NULL |
| | | UNIQUE(`user_id`, `product_id`) |

---

## 6. REST API 接口

所有响应格式：`ApiResponse<T>`

```json
{ "success": true, "message": "操作成功", "data": T }
{ "success": false, "message": "错误信息", "data": null }
```

### 6.1 认证（无需 JWT）

| 方法 | 路径 | 请求体 | 响应 `data` | 说明 |
|------|------|--------|-------------|------|
| POST | `/api/auth/register` | `{ username, password, email }` | `{ token, user }` | 注册 |
| POST | `/api/auth/login` | `{ username, password }` | `{ token, user }` | 登录 |
| POST | `/api/auth/validate` | `{ token }` | `{ id, username, role, tokenValid }` | 校验 Token |

### 6.2 商品（列表/详情公开，创建需认证）

| 方法 | 路径 | 请求体 | 响应 `data` | 说明 |
|------|------|--------|-------------|------|
| GET | `/api/products` | — | `Product[]` | 商品列表 |
| GET | `/api/products/{id}` | — | `Product` | 商品详情 |
| POST | `/api/products` | `{ name, price, stock }` | `Product` | 新增商品 |

### 6.3 秒杀

| 方法 | 路径 | 请求体 | 响应 `data` | 说明 |
|------|------|--------|-------------|------|
| POST | `/api/seckill` | `{ productId, userId }` | `Order` | 下单（1 件） |

### 6.4 订单

| 方法 | 路径 | 响应 `data` | 说明 |
|------|------|-------------|------|
| GET | `/api/orders` | `Order[]` | 订单列表 |
| GET | `/api/orders/{id}` | `Order` | 订单详情 |

### 6.5 购物车

| 方法 | 路径 | 请求体 | 响应 `data` | 说明 |
|------|------|--------|-------------|------|
| GET | `/api/cart` | — | `CartItemResponse[]` | 购物车列表（含商品名/价格/图标） |
| POST | `/api/cart` | `{ productId, quantity? }` | `CartItem` | 加购（已有则增加数量） |
| PUT | `/api/cart` | `{ productId, quantity }` | `CartItem` | 修改数量 |
| DELETE | `/api/cart/{productId}` | — | `null` | 删除购物车项 |
| GET | `/api/cart/count` | — | `int` | 购物车商品种数 |

### 6.6 数据模型（JSON 结构）

```typescript
interface Product {
  id: number; name: string; price: number; stock: number
}

interface Order {
  id: number; productId: number; userId: number
  amount: number; quantity: number; status: string; createdAt: string
}

interface CartItem {
  id: number; userId: number; productId: number; quantity: number
}

interface CartItemResponse {
  id: number; userId: number; productId: number
  productName: string; productIcon: string; productPrice: number; quantity: number
}
```

---

## 7. 安全认证流程（JWT SSO）

### 7.1 登录流程

```
POST /api/auth/login
  │
  ▼
UserService.login()
  ├── UserRepository.findByUsername(username)
  ├── BCryptPasswordEncoder.matches(rawPassword, storedHash)
  ├── JwtTokenProvider.generateToken(userId, username, role)
  │     ├── Claims: sub=userId, username=username, role=role
  │     ├── Sign: HS256 (HMAC-SHA256) with jwt.secret
  │     └── Expiry: 86400000ms (24h)
  └── 返回 { token, user }
```

### 7.2 请求认证流程

```
Authorization: Bearer <jwt>
  │
  ▼
JwtAuthFilter.doFilterInternal()
  ├── 提取 "Bearer " 后的 token
  ├── JwtTokenProvider.validateToken(token)
  │     └── Jwts.parser().verifyWith(key).build().parseSignedClaims(token)
  ├── 创建 JwtUserPrincipal(userId, username, role)
  ├── 创建 UsernamePasswordAuthenticationToken(principal, null, authorities)
  └── SecurityContextHolder.getContext().setAuthentication(auth)
```

### 7.3 JWT 配置

| 参数 | 值 |
|------|-----|
| 密钥 | `"mall-sso-secret-key-2026-must-be-at-least-256-bits-long-for-hs256"` |
| 算法 | HS256 (HMAC-SHA256) |
| 签发者 (`iss`) | `mall-sso` |
| 有效期 | 24 小时 (86,400,000 ms) |
| Subject (`sub`) | 用户 ID |

### 7.4 安全配置（SecurityConfig）

| 路径模式 | 访问控制 |
|----------|----------|
| `/api/auth/**` | 全部放行 |
| `/api/products`, `/api/products/**` | 全部放行 |
| `/api/seckill` | 需认证 |
| `/api/orders`, `/api/orders/**` | 需认证 |
| 其他所有路径 | 需认证 |

- 会话管理: **STATELESS**（无状态）
- CSRF: **禁用**
- CORS: 允许所有来源、方法、头
- 密码编码: `BCryptPasswordEncoder`

---

## 8. 秒杀流程（Seckill）

```
POST /api/seckill  { productId, userId }
  │
  ▼
SeckillService.doSeckill()
  │
  ├── 1. 获取 Redisson 分布式锁
  │      RLock lock = redissonClient.getLock("seckill:lock:" + productId)
  │      boolean locked = lock.tryLock(2, 10, TimeUnit.SECONDS)
  │      → 失败: "系统繁忙，请稍后重试"
  │
  ├── 2. 查询商品
  │      Product product = productRepository.findById(productId)
  │      → 不存在: "商品不存在"
  │
  ├── 3. 检查库存
  │      product.getStock() <= 0
  │      → "商品已售罄"
  │
  ├── 4. 扣减库存
  │      product.setStock(product.getStock() - 1)
  │      productRepository.save(product)
  │
  ├── 5. 创建订单
  │      Order order = new Order(productId, userId, product.getPrice(), 1, "CREATED")
  │      orderRepository.save(order)
  │
  ├── 6. 发送 Kafka 事件
  │      orderEventProducer.sendOrderCreated(order)
  │      → Topic: "mall-order-created"
  │
  └── 7. 释放锁（Redisson 自动管理，finally 块中 unlock）
```

### 关键设计要点

| 要点 | 方式 |
|------|------|
| 并发控制 | `Redisson RLock`，按商品 ID 分片锁，等待 2s，持有最多 10s |
| 库存扣减 | 先查缓存锁 → 再写 DB（Spring `@Transactional`） |
| 异步解耦 | 下单后发 Kafka `mall-order-created` 事件 |
| 前端反馈 | 成功触发彩纸特效 + 刷新商品列表 |

---

## 9. 部署与构建

### 9.1 构建命令

```bash
# 构建并启动所有服务
cd /Users/qiyihao/code/mall
docker compose down -v    # 清除旧数据（首次/重建用）
docker compose build       # 构建所有镜像
docker compose up -d       # 后台启动
```

### 9.2 后端 Docker 构建

```dockerfile
# Stage 1: build
FROM maven:3.9-eclipse-temurin-21 AS build
COPY pom.xml api/pom.xml core/pom.xml infra/pom.xml ./
COPY api/src api/src
COPY core/src core/src
COPY infra/src infra/src
RUN mvn package -DskipTests -B

# Stage 2: run
FROM eclipse-temurin:21-jre-alpine
COPY --from=build api/target/*.jar app.jar
EXPOSE 8080
CMD ["java", "-jar", "app.jar"]
```

### 9.3 前端 Docker 构建

```dockerfile
# Stage 1: build
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src/ src/ public/ public/ index.html vite.config.ts tsconfig*.json ./
RUN npm run build

# Stage 2: nginx
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### 9.4 Nginx 配置

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location /api/ {
        proxy_pass http://mall-backend:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 9.5 Docker Compose 服务清单

| 服务 | 镜像 | 端口 | 依赖 |
|------|------|------|------|
| `postgres` | postgres:16-alpine | 5432 | — |
| `redis` | redis:7-alpine | 6379 | — |
| `zookeeper` | confluentinc/cp-zookeeper:7.6.0 | 2181 | — |
| `kafka` | confluentinc/cp-kafka:7.6.0 | 9092 | zookeeper (healthy) |
| `mall-backend` | mall-mall-backend | 8080 | postgres, redis, kafka (healthy) |
| `mall-frontend` | mall-mall-frontend | 3000 → 80 | mall-backend |

### 9.6 关键配置（application.yml）

```yaml
server.port: 8080
jwt.secret: mall-sso-secret-key-2026-must-be-at-least-256-bits-long-for-hs256
jwt.expiration-ms: 86400000

spring.threads.virtual.enabled: true

spring.datasource:
  url: jdbc:postgresql://postgres:5432/mall
  username: mall
  password: mall123

spring.jpa.hibernate.ddl-auto: update

spring.data.redis:
  host: redis
  port: 6379

spring.kafka.bootstrap-servers: kafka:9092
```

---

## 10. 前端架构

### 10.1 技术选型

- **框架**: React 19 + TypeScript
- **构建工具**: Vite
- **HTTP 客户端**: 原生 `fetch`（`api()` 辅助函数自动注入 Bearer token）
- **状态管理**: React Context（`AuthCtx`）+ `useState`/`useCallback`
- **容器**: nginx (Alpine) 托管静态文件

### 10.2 组件树

```
App (AuthCtx Provider)
├── Particles（背景粒子动画）
├── ToastContainer（通知消息）
├── Header（标题 + 用户信息 + 退出）
├── Tabs（🛍️ 商品 / 🛒 购物车 / 📋 订单 / ⚙️ 管理）
├── ShopPage
│   ├── Confetti（秒杀成功彩纸特效）
│   └── ProductCard[]（商品卡片，含 RippleButton）
│       ├── 库存进度条
│       ├── 🛒 加入购物车
│       └── ⚡ 秒杀
├── CartPage
│   └── CartItem[]（购物车行，± 按钮、移除）
├── OrdersPage
│   └── OrderItem[]（订单行）
└── AdminPage
    └── 商品创建表单
```

### 10.3 核心逻辑

| 功能 | 实现 |
|------|------|
| 认证状态 | `localStorage` 存 `token` 和 `user`，`AuthCtx` 全局提供 |
| API 请求 | `api()` 函数自动从 localStorage 读取 token 注入 `Authorization` 头 |
| 购物车计数 | 切换 tab 时自动调用 `GET /api/cart/count` |
| 视觉效果 | 深色玻璃拟态、粒子背景、按钮涟漪、骨架屏加载、库存条流光动画 |

### 10.4 UI 特效清单

| 特效 | 触发时机 |
|------|----------|
| 粒子漂浮 | 始终（页面背景） |
| 骨架屏 shimmer | 商品列表加载中 |
| 卡片入场 fadeUp | 页面载入（交错延迟） |
| 卡片光效跟随 | 鼠标在商品卡上移动 |
| 按钮涟漪 | 点击任意主要按钮 |
| Toast 滑入 | 操作反馈 |
| 彩纸飘落 | 秒杀成功 |
| 库存条流光 | 始终 |
| 低库存脉冲 | 库存 ≤ 10 |
| 标签页弹出 | 切换 Tab |
