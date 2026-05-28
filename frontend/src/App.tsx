import { useEffect, useState, useCallback, createContext, useContext, useRef } from 'react'
import './index.css'

// ── Types ──
interface Product { id: number; name: string; price: number; stock: number }
interface CartItemView {
  id: number; userId: number; productId: number
  productName: string; productIcon: string; productPrice: number; quantity: number
}
interface Order {
  id: number; productId: number; userId: number
  amount: number; quantity: number; status: string; createdAt: string; addressId?: number
}
interface User { id: number; username: string; email: string; role: string }
interface UserAddress {
  id: number; userId: number; receiverName: string; phone: string
  province: string; city: string; district: string; detailAddress: string; isDefault: boolean
}
interface Payment { id: number; orderId: number; amount: number; method: string; status: string; tradeNo: string }

interface AuthState {
  token: string | null; user: User | null
  login: (token: string, user: User) => void; logout: () => void
}
const AuthCtx = createContext<AuthState>(null!)
export const useAuth = () => useContext(AuthCtx)
type Page = 'home' | 'product' | 'cart' | 'checkout' | 'pay' | 'orders' | 'me'

const API = import.meta.env.VITE_API_URL || ''
function api(url: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token')
  const headers: Record<string, string> = {
    'Content-Type': 'application/json', ...(options.headers as Record<string, string>),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`
  return fetch(`${API}${url}`, { ...options, headers })
}

const productIcons: Record<string, string> = {
  iPhone:'📱', 华为:'📱', 小米:'📱', MacBook:'💻', AirPods:'🎧',
  PlayStation:'🎮', Samsung:'📱', OPPO:'📱', vivo:'📱', DJI:'🚁',
  Dyson:'🧹', Nintendo:'🎮',
}
function getIcon(n: string) {
  for (const [k,v] of Object.entries(productIcons)) if (n.includes(k)) return v
  return '📦'
}

let toastId = 0

// ── API helpers ──
async function fetchProducts(keyword?: string): Promise<Product[]> {
  const url = keyword ? `/api/products?keyword=${encodeURIComponent(keyword)}` : '/api/products'
  const r = await api(url); const j = await r.json(); return j.success ? j.data : []
}
async function fetchOrders(status?: string): Promise<Order[]> {
  const url = status ? `/api/orders?status=${status}` : '/api/orders'
  const r = await api(url); const j = await r.json(); return j.success ? j.data : []
}
async function fetchAddresses(): Promise<UserAddress[]> {
  const r = await api('/api/addresses'); const j = await r.json(); return j.success ? j.data : []
}
async function fetchCart(): Promise<CartItemView[]> {
  const r = await api('/api/cart'); const j = await r.json(); return j.success ? j.data : []
}
async function fetchCartCount(): Promise<number> {
  const r = await api('/api/cart/count'); const j = await r.json(); return j.success ? j.data : 0
}

// ── Components ──
function RippleBtn({ children, onClick, className, disabled, ...props }: any) {
  const ref = useRef<HTMLButtonElement>(null)
  const [ripples, setR] = useState<{x:number;y:number;id:number}[]>([])
  const click = (e: React.MouseEvent) => {
    const rect = ref.current!.getBoundingClientRect()
    const id = Date.now()
    setR(p => [...p, { x: e.clientX-rect.left, y: e.clientY-rect.top, id }])
    setTimeout(() => setR(p => p.filter(r => r.id !== id)), 600)
    onClick?.(e)
  }
  return (
    <button ref={ref} className={className} disabled={disabled} onClick={click} {...props}>
      {children}
      {ripples.map(r => <span key={r.id} className="ripple" style={{left:r.x,top:r.y}} />)}
    </button>
  )
}

function Toast({ toasts }: { toasts: {id:number;type:string;message:string}[] }) {
  return (
    <div className="toast-c">
      {toasts.map(t => <div key={t.id} className={`toast ${t.type}`}>{t.message}</div>)}
    </div>
  )
}

// ── Banner Carousel ──
const banners = [
  { id: 1, title: '618 年中大促', sub: '全场低至 5 折', color: 'linear-gradient(135deg, #C91623, #ff4757)', icon: '🎉' },
  { id: 2, title: '新品首发', sub: 'iPhone 16 Pro Max 现货', color: 'linear-gradient(135deg, #1a1a2e, #16213e)', icon: '📱' },
  { id: 3, title: '数码狂欢', sub: '最高 24 期免息', color: 'linear-gradient(135deg, #0f3443, #34e89e)', icon: '💻' },
]

function Banner({ onProductClick }: { onProductClick?: (p: Product) => void }) {
  const [idx, setIdx] = useState(0)
  const [products, setProducts] = useState<Product[]>([])
  useEffect(() => { fetchProducts().then(setProducts) }, [])
  useEffect(() => { const t = setInterval(() => setIdx(i => (i+1) % banners.length), 4000); return () => clearInterval(t) }, [])

  return (
    <div className="banner-wrap">
      <div className="banner-main">
        <div className="banner-slider" style={{ transform: `translateX(-${idx * 100}%)` }}>
          {banners.map(b => (
            <div key={b.id} className="banner-slide" style={{ background: b.color }}>
              <div className="banner-text">
                <div className="banner-icon">{b.icon}</div>
                <div className="banner-title">{b.title}</div>
                <div className="banner-sub">{b.sub}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="banner-dots">
          {banners.map((_, i) => <span key={i} className={`dot ${i===idx?'active':''}`} onClick={() => setIdx(i)} />)}
        </div>
      </div>
      <div className="banner-side">
        <div className="banner-side-title">🔥 热销推荐</div>
        {products.slice(0, 4).map((p, i) => (
          <div key={p.id} className="banner-side-item" style={{animationDelay:`${i*0.05}s`}} onClick={() => onProductClick?.(p)}>
            <span className="bs-icon">{getIcon(p.name)}</span>
            <span className="bs-name">{p.name.length > 14 ? p.name.slice(0,14)+'…' : p.name}</span>
            <span className="bs-price">¥{p.price.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Loading Skeleton ──
function ProductSkeleton() {
  return (
    <div className="product-grid">
      {Array.from({length:8}).map((_,i) => (
        <div key={i} className="p-card skeleton-card">
          <div className="skeleton" style={{width:'100%',height:160,borderRadius:12,marginBottom:12}} />
          <div className="skeleton" style={{width:'80%',height:18,marginBottom:8}} />
          <div className="skeleton" style={{width:'50%',height:14,marginBottom:4}} />
          <div className="skeleton" style={{width:'35%',height:22}} />
        </div>
      ))}
    </div>
  )
}

// ── Product Card ──
function ProductCard({ p, onBuy, onCart, onDetail, style }: { p: Product; onBuy: (p:Product)=>void; onCart: (p:Product)=>void; onDetail: (p:Product)=>void; style?: React.CSSProperties }) {
  return (
    <div className="p-card" style={style} onClick={() => onDetail(p)}>
      <div className="p-card-icon">{getIcon(p.name)}</div>
      <div className="p-card-name">{p.name}</div>
      <div className="p-card-desc">{p.name.includes('iPhone')?'A18 Pro 芯片 · 4800万像素':p.name.includes('华为')?'鸿蒙OS · 卫星通信':p.name.includes('小米')?'徕卡光学 · 骁龙8 Elite':'限时特惠'}</div>
      <div className="p-card-price">¥{p.price.toLocaleString()}<span>.00</span></div>
      <div className="p-card-bar">
        <div className={`p-card-bar-fill ${p.stock<=10?'pulse':''}`} style={{width:`${Math.min(100,(p.stock/150)*100)}%`}} />
      </div>
      <div className="p-card-actions" onClick={e => e.stopPropagation()}>
        <RippleBtn className="p-card-cart" onClick={() => onCart(p)}>🛒</RippleBtn>
        <RippleBtn className="p-card-buy" onClick={() => onBuy(p)}>立即购买</RippleBtn>
      </div>
    </div>
  )
}

// ── Pages ──
function HomePage({ onToast, onViewProduct, onBuyNow }: {
  onToast: (t:string,m:string)=>void; onViewProduct: (p:Product)=>void; onBuyNow: (p:Product)=>Promise<void>
}) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const { logout } = useAuth()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [cartCount, setCartCount] = useState(0)
  const [brand, setBrand] = useState('')
  const [flashTime, setFlashTime] = useState({h:2,m:0,s:0})
  const flashEnd = useRef(Date.now() + 2 * 60 * 60 * 1000)

  useEffect(() => {
    setLoading(true)
    fetchProducts().then(p => { setProducts(p); setLoading(false) })
    fetchCartCount().then(setCartCount)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      const diff = Math.max(0, flashEnd.current - Date.now())
      setFlashTime({
        h: Math.floor(diff / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const search = async () => {
    setLoading(true)
    setBrand('')
    const p = await fetchProducts(keyword)
    setProducts(p); setLoading(false)
  }

  const addCart = async (p: Product) => {
    try {
      const r = await api('/api/cart', { method:'POST', body:JSON.stringify({productId:p.id}) })
      const j = await r.json()
      if (j.success) { onToast('success', '已加入购物车'); fetchCartCount().then(setCartCount) }
      else onToast('error', j.message)
    } catch { onToast('error', '网络错误') }
  }

  const categories = ['📱 手机', '💻 电脑', '🎧 耳机', '🎮 游戏', '🚁 无人机', '🧹 家电']

  const brandMatch = (p: Product, b: string) => {
    if (!b) return true
    if (b === 'Apple') return ['iPhone','MacBook','AirPods'].some(k => p.name.includes(k))
    if (b === '华为') return p.name.includes('华为')
    if (b === '小米') return p.name.includes('小米')
    if (b === '国际品牌') return ['PlayStation','Samsung','DJI','Nintendo','Dyson'].some(k => p.name.includes(k))
    if (b === '国货精选') return ['iPhone','MacBook','AirPods','华为','小米','PlayStation','Samsung','DJI','Nintendo','Dyson'].every(k => !p.name.includes(k))
    return true
  }
  const filteredProducts = brand ? products.filter(p => brandMatch(p, brand)) : products
  const flashProducts = products.slice(0, 4)
  const brands = ['全部', 'Apple', '华为', '小米', '国际品牌', '国货精选']

  return (
    <div className="page-home">
      {/* Top Nav */}
      <div className="top-bar">
        <div className="top-inner">
          <div className="top-logo">闪电商城</div>
          <div className="top-search">
            <input value={keyword} onChange={e => setKeyword(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()} placeholder="搜索商品" />
            <RippleBtn className="top-search-btn" onClick={search}>🔍</RippleBtn>
          </div>
          <div className="top-actions">
            <span className="top-user">👋 {user.username}</span>
            <button className="top-logout" onClick={logout}>退出</button>
          </div>
        </div>
      </div>

      {/* Banner */}
      <Banner onProductClick={p => onViewProduct(p)} />

      {/* Categories */}
      <div className="categories">
        {categories.map((c,i) => <div key={i} className="cat-item" onClick={() => { setKeyword(c.slice(2)); search() }}><span>{c}</span></div>)}
      </div>

      {/* Quick Nav */}
      <div className="quick-nav">
        <div className="quick-item" onClick={() => document.querySelector('.flash-sale')?.scrollIntoView({behavior:'smooth'})}>⚡ 限时秒杀</div>
        <div className="quick-item" onClick={() => document.querySelector('.brand-section')?.scrollIntoView({behavior:'smooth'})}>🏆 品牌精选</div>
        <div className="quick-item" onClick={() => document.querySelector('.product-grid')?.scrollIntoView({behavior:'smooth'})}>🔥 热销爆款</div>
      </div>

      {/* Flash Sale Section */}
      {!loading && (
        <div className="flash-sale">
          <div className="flash-header">
            <div className="flash-title">
              <span className="flash-bolt">⚡</span>
              <h2>限时秒杀</h2>
            </div>
            <div className="flash-countdown">
              <span>距结束</span>
              <div className="cd-wrap">
                <span className="cd-digit">{String(flashTime.h).padStart(2,'0')}</span>
                <span className="cd-sep">:</span>
                <span className="cd-digit">{String(flashTime.m).padStart(2,'0')}</span>
                <span className="cd-sep">:</span>
                <span className="cd-digit">{String(flashTime.s).padStart(2,'0')}</span>
              </div>
            </div>
            <span className="flash-more">更多 ›</span>
          </div>
          <div className="flash-grid">
            {flashProducts.map((p, i) => (
              <div key={p.id} className="flash-card" style={{animationDelay:`${i*0.08}s`}} onClick={() => onViewProduct(p)}>
                <div className="flash-badge">限时</div>
                <div className="flash-card-icon">{getIcon(p.name)}</div>
                <div className="flash-card-name">{p.name}</div>
                <div className="flash-card-price">
                  <span className="fp-sale">¥{Math.round(p.price * 0.65).toLocaleString()}</span>
                  <span className="fp-original">¥{p.price.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Brand Selection */}
      <div className="brand-section">
        <div className="brand-header">
          <span className="brand-icon">🏆</span>
          <h2>品牌精选</h2>
        </div>
        <div className="brand-tabs">
          {brands.map(b => (
            <button key={b} className={`brand-tab ${(!brand && b === '全部') || brand === b ? 'active' : ''}`} onClick={() => setBrand(b === '全部' ? '' : b)}>
              {b === '全部' ? '🌟 全部' : b === 'Apple' ? '🍎 Apple' : b === '华为' ? '📱 华为' : b === '小米' ? '📱 小米' : b}
            </button>
          ))}
        </div>
      </div>

      {/* Products */}
      <div className="section-title">
        <h2>🔥 {brand || '热销商品'}</h2>
        <span>{filteredProducts.length} 件商品</span>
      </div>

      {loading ? <ProductSkeleton /> : (
        <div className="product-grid">
          {filteredProducts.map((p, i) => <ProductCard key={p.id} p={p} style={{animationDelay:`${i*0.06}s`} as React.CSSProperties} onBuy={async (prod) => { await addCart(prod); onBuyNow(prod) }} onCart={addCart} onDetail={onViewProduct} />)}
        </div>
      )}

      {/* Cart Float */}
      <div className="cart-float" onClick={() => window.dispatchEvent(new CustomEvent('navigate', {detail:'cart'}))}>
        🛒 {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
      </div>
    </div>
  )
}

function ProductDetail({ product, onBack, onToast, onBuyNow }: {
  product: Product; onBack: ()=>void; onToast: (t:string,m:string)=>void; onBuyNow: (p:Product)=>Promise<void>
}) {
  const addCart = async () => {
    try {
      const r = await api('/api/cart', { method:'POST', body:JSON.stringify({productId:product.id}) })
      const j = await r.json()
      onToast(j.success ? 'success' : 'error', j.success ? '已加入购物车' : j.message)
    } catch { onToast('error', '网络错误') }
  }

  return (
    <div className="page-detail">
      <div className="detail-top">
        <RippleBtn className="detail-back" onClick={onBack}>← 返回</RippleBtn>
      </div>
      <div className="detail-body">
        <div className="detail-hero">
          <div className="detail-icon">{getIcon(product.name)}</div>
          <div className="detail-cat-badge">{product.name.includes('iPhone')||product.name.includes('MacBook')||product.name.includes('AirPods')?'Apple':product.name.includes('华为')?'华为':product.name.includes('小米')?'小米':product.name.includes('PlayStation')||product.name.includes('Samsung')?'国际品牌':'国货精选'}</div>
        </div>
        <div className="detail-info">
          <h1 className="detail-name">{product.name}</h1>
          <div className="detail-price-wrap">
            <span className="detail-price">¥{product.price.toLocaleString()}</span>
            <span className="detail-tax">含税 · 免运费</span>
          </div>
          <div className="detail-stock">
            <div className="detail-stock-bar">
              <div className={`detail-stock-fill ${product.stock<=10?'pulse':''}`} style={{width:`${Math.min(100,(product.stock/150)*100)}%`}} />
            </div>
            <span>已售 {200-product.stock} 件 · 库存 {product.stock} 件</span>
          </div>
          <div className="detail-desc">
            <p>{product.name} 搭载顶级处理器，拥有卓越性能和出色的用户体验。限时优惠，立即抢购！</p>
          </div>
          <div className="detail-actions">
            <RippleBtn className="detail-add-cart" onClick={addCart}>🛒 加入购物车</RippleBtn>
            <RippleBtn className="detail-buy-now" onClick={() => onBuyNow(product)}>⚡ 立即购买</RippleBtn>
          </div>
        </div>
      </div>
    </div>
  )
}

function CartPage({ onToast, onCheckout }: { onToast: (t:string,m:string)=>void; onCheckout: ()=>void }) {
  const [items, setItems] = useState<CartItemView[]>([])
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<Set<number>>(new Set())

  const load = useCallback(async () => { setItems(await fetchCart()) }, [])
  useEffect(() => { load() }, [load])

  const toggle = (productId: number) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(productId)) next.delete(productId); else next.add(productId)
      return next
    })
  }

  const updateQty = async (productId: number, q: number) => {
    if (q < 1) return; setBusy(true)
    try { await api('/api/cart', { method:'PUT', body:JSON.stringify({productId,quantity:q}) }); await load() }
    catch { onToast('error','更新失败') }
    finally { setBusy(false) }
  }

  const remove = async (productId: number) => {
    setBusy(true)
    try { await api(`/api/cart/${productId}`, { method:'DELETE' }); await load(); onToast('info','已移除') }
    catch { onToast('error','移除失败') }
    finally { setBusy(false) }
  }

  const total = items.filter(i => selected.has(i.productId)).reduce((s,i) => s + i.productPrice * i.quantity, 0)
  const allSelected = items.length > 0 && selected.size === items.length

  return (
    <div className="page-cart">
      <div className="page-header"><h2>🛒 购物车</h2></div>
      {items.length === 0 ? <div className="cart-empty">购物车是空的</div> : (
        <>
          {items.map((item,i) => (
            <div key={item.id} className={`cart-item ${selected.has(item.productId)?'selected':''}`} style={{animationDelay:`${i*0.04}s`}}>
              <div className={`cart-check ${selected.has(item.productId)?'checked':''}`} onClick={() => toggle(item.productId)}>
                {selected.has(item.productId) ? '✓' : ''}
              </div>
              <div className="cart-item-icon">{item.productIcon}</div>
              <div className="cart-item-info">
                <div className="cart-item-name">{item.productName}</div>
                <div className="cart-item-price">¥{item.productPrice.toLocaleString()}</div>
              </div>
              <div className="cart-item-qty">
                <button className="qty-btn" disabled={busy||item.quantity<=1} onClick={() => updateQty(item.productId, item.quantity-1)}>−</button>
                <span className="qty-val">{item.quantity}</span>
                <button className="qty-btn" disabled={busy} onClick={() => updateQty(item.productId, item.quantity+1)}>+</button>
              </div>
              <div className="cart-item-sub">¥{(item.productPrice*item.quantity).toLocaleString()}</div>
              <button className="cart-item-del" disabled={busy} onClick={() => remove(item.productId)}>✕</button>
            </div>
          ))}
          <div className="cart-actions">
            <div className="cart-select-all" onClick={() => setSelected(allSelected ? new Set() : new Set(items.map(i => i.productId)))}>
              <div className={`cart-check ${allSelected?'checked':''}`}>{allSelected?'✓':''}</div>
              <span>全选</span>
            </div>
            <div className="cart-total-wrap">
              <span>合计：<b>¥{total.toLocaleString()}</b></span>
            </div>
            <RippleBtn className="cart-checkout-btn" disabled={selected.size === 0} onClick={onCheckout}>去结算 ({selected.size})</RippleBtn>
          </div>
        </>
      )}
    </div>
  )
}

function CheckoutPage({ onToast, onBack, onPay }: { onToast: (t:string,m:string)=>void; onBack: ()=>void; onPay: (orderId:number) => void }) {
  const [addresses, setAddresses] = useState<UserAddress[]>([])
  const [addrId, setAddrId] = useState<number|undefined>()
  const [items, setItems] = useState<CartItemView[]>([])
  const [showAddrForm, setShowAddrForm] = useState(false)
  const [addrForm, setAddrForm] = useState({receiverName:'',phone:'',province:'',city:'',district:'',detailAddress:'',isDefault:false})

  useEffect(() => {
    fetchAddresses().then(a => { setAddresses(a); if (a.length > 0) setAddrId(a[0].id) })
    fetchCart().then(i => setItems(i))
  }, [])

  const total = items.reduce((s,i) => s + i.productPrice * i.quantity, 0)

  const submitOrder = async () => {
    if (!addrId) { onToast('error', '请选择收货地址'); return }
    if (items.length === 0) { onToast('error', '购物车为空'); return }

    try {
      const orderPromises = items.map(item =>
        api('/api/seckill', { method:'POST', body:JSON.stringify({productId:item.productId}) }).then(r => r.json())
      )
      const results = await Promise.all(orderPromises)
      const successOrders = results.filter(r => r.success).map(r => r.data)

      if (successOrders.length === 0) { onToast('error', results[0]?.message || '下单失败'); return }

      await api('/api/orders/all', { method:'GET' })

      onToast('success', `成功创建 ${successOrders.length} 个订单`)
      onPay(successOrders[0].id)
    } catch { onToast('error', '下单失败') }
  }

  const saveAddr = async () => {
    try {
      const r = await api('/api/addresses', { method:'POST', body:JSON.stringify(addrForm) })
      const j = await r.json()
      if (j.success) {
        onToast('success', '地址添加成功')
        setShowAddrForm(false)
        const a = await fetchAddresses(); setAddresses(a); if (a.length > 0) setAddrId(a[0].id)
        setAddrForm({receiverName:'',phone:'',province:'',city:'',district:'',detailAddress:'',isDefault:false})
      } else onToast('error', j.message)
    } catch { onToast('error', '添加失败') }
  }

  return (
    <div className="page-checkout">
      <div className="page-header"><RippleBtn className="detail-back" onClick={onBack}>← 返回</RippleBtn><h2>📋 确认订单</h2></div>

      <div className="checkout-section">
        <div className="checkout-section-title">📍 收货地址</div>
        {addresses.length === 0 ? (
          <div className="checkout-no-addr" onClick={() => setShowAddrForm(true)}>+ 添加收货地址</div>
        ) : (
          <div className="addr-list">
            {addresses.map(a => (
              <div key={a.id} className={`addr-item ${addrId === a.id ? 'selected' : ''}`} onClick={() => setAddrId(a.id)}>
                <div className="addr-name">{a.receiverName} <span>{a.phone}</span></div>
                <div className="addr-detail">{a.province} {a.city} {a.district} {a.detailAddress}</div>
                {a.isDefault && <span className="addr-tag">默认</span>}
              </div>
            ))}
            <RippleBtn className="addr-add-btn" onClick={() => setShowAddrForm(true)}>+ 新增地址</RippleBtn>
          </div>
        )}
      </div>

      {showAddrForm && (
        <div className="addr-form-overlay" onClick={() => setShowAddrForm(false)}>
          <div className="addr-form" onClick={e => e.stopPropagation()}>
            <h3>添加地址</h3>
            {['receiverName','phone','province','city','district','detailAddress'].map(f => (
              <div key={f} className="form-group">
                <label>{ {receiverName:'收件人',phone:'手机号',province:'省',city:'市',district:'区',detailAddress:'详细地址'}[f] }</label>
                <input value={(addrForm as any)[f]} onChange={e => setAddrForm(p => ({...p,[f]:e.target.value}))} placeholder={`请输入${f}`} />
              </div>
            ))}
            <label><input type="checkbox" checked={addrForm.isDefault} onChange={e => setAddrForm(p => ({...p,isDefault:e.target.checked}))} /> 设为默认地址</label>
            <RippleBtn className="btn-primary" onClick={saveAddr} style={{marginTop:12}}>保存地址</RippleBtn>
          </div>
        </div>
      )}

      <div className="checkout-section">
        <div className="checkout-section-title">🛒 商品清单</div>
        {items.map((item,i) => (
          <div key={item.id} className="checkout-item" style={{animationDelay:`${i*0.04}s`}}>
            <span className="checkout-item-icon">{item.productIcon}</span>
            <span className="checkout-item-name">{item.productName}</span>
            <span className="checkout-item-qty">x{item.quantity}</span>
            <span className="checkout-item-price">¥{(item.productPrice*item.quantity).toLocaleString()}</span>
          </div>
        ))}
      </div>

      <div className="checkout-footer">
        <div className="checkout-total">合计：<b>¥{total.toLocaleString()}</b></div>
        <RippleBtn className="btn-primary btn-lg" onClick={submitOrder}>提交订单</RippleBtn>
      </div>
    </div>
  )
}

function PayPage({ onToast, onBack, onDone }: { onToast: (t:string,m:string)=>void; onBack: ()=>void; onDone: ()=>void }) {
  const [orders, setOrders] = useState<Order[]>([])
  const [paying, setPaying] = useState<number|null>(null)
  const [method, setMethod] = useState<'ALIPAY'|'WECHAT'>('ALIPAY')

  useEffect(() => { fetchOrders('UNPAID').then(setOrders) }, [])

  const pay = async (orderId: number) => {
    setPaying(orderId)
    try {
      const r1 = await api(`/api/pay/create/${orderId}`, { method:'POST', body:JSON.stringify({method}) })
      const j1 = await r1.json()
      if (!j1.success) { onToast('error', j1.message); setPaying(null); return }

      await new Promise(r => setTimeout(r, 1500))

      const r2 = await api(`/api/pay/${j1.data.id}/pay`, { method:'POST' })
      const j2 = await r2.json()
      if (j2.success) {
        onToast('success', `🎉 支付成功！交易号: ${j2.data.tradeNo}`)
        const o = await fetchOrders('UNPAID'); setOrders(o)
      } else onToast('error', j2.message)
    } catch { onToast('error', '支付失败') }
    finally { setPaying(null) }
  }

  const allUnpaid = orders.filter(o => o.status === 'UNPAID')

  return (
    <div className="page-pay">
      <div className="page-header"><RippleBtn className="detail-back" onClick={onBack}>← 返回</RippleBtn><h2>💳 收银台</h2></div>

      {allUnpaid.length === 0 ? (
        <div className="pay-empty">
          <div className="pay-empty-icon">✅</div>
          <h3>暂无待支付订单</h3>
          <RippleBtn className="btn-primary" onClick={onDone}>返回首页</RippleBtn>
        </div>
      ) : (
        <>
          <div className="pay-methods">
            <div className="pay-methods-title">选择支付方式</div>
            <div className={`pay-method ${method==='ALIPAY'?'active':''}`} onClick={() => setMethod('ALIPAY')}>
              <span className="pay-method-icon" style={{background:'#1677ff'}}>支</span>
              <span>支付宝</span>
              {method==='ALIPAY' && <span className="pay-check">✓</span>}
            </div>
            <div className={`pay-method ${method==='WECHAT'?'active':''}`} onClick={() => setMethod('WECHAT')}>
              <span className="pay-method-icon" style={{background:'#07c160'}}>微</span>
              <span>微信支付</span>
              {method==='WECHAT' && <span className="pay-check">✓</span>}
            </div>
          </div>

          {allUnpaid.map((order, i) => (
            <div key={order.id} className="pay-order" style={{animationDelay:`${i*0.08}s`}}>
              <div className="pay-order-info">
                <span className="pay-order-id">订单 #{order.id}</span>
                <span className="pay-order-amount">¥{order.amount.toLocaleString()}</span>
              </div>
              <div className="pay-order-qr">
                <div className="pay-qr-placeholder">
                  {paying === order.id ? (
                    <div className="pay-spinner-wrap">
                      <div className="pay-spinner" />
                      <span>支付处理中...</span>
                    </div>
                  ) : (
                    <div className="pay-qr-scan">
                      <div className="pay-qr-code">
                        {Array.from({length:64}).map((_,j) => <div key={j} className={`qr-dot ${Math.random() > 0.4 ? 'active' : ''}`} />)}
                      </div>
                      <span>请使用{method==='ALIPAY'?'支付宝':'微信'}扫码支付</span>
                    </div>
                  )}
                </div>
              </div>
              <RippleBtn className="btn-primary btn-lg" disabled={paying !== null} onClick={() => pay(order.id)}>
                {paying === order.id ? '支付中...' : `去支付 ¥${order.amount.toLocaleString()}`}
              </RippleBtn>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

function OrdersPage({ onToast }: { onToast: (t:string,m:string)=>void }) {
  const [orders, setOrders] = useState<Order[]>([])
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [products, setProducts] = useState<Product[]>([])

  useEffect(() => {
    fetchOrders(statusFilter || undefined).then(setOrders)
    fetchProducts().then(setProducts)
  }, [statusFilter])

  const pMap = new Map(products.map(p => [p.id, p]))
  const tabs = [
    { label: '全部', value: '' },
    { label: '待支付', value: 'UNPAID' },
    { label: '待发货', value: 'PAID' },
    { label: '待收货', value: 'SHIPPED' },
    { label: '已完成', value: 'RECEIVED' },
  ]

  return (
    <div className="page-orders">
      <div className="page-header"><h2>📋 我的订单</h2></div>
      <div className="order-tabs">
        {tabs.map(t => (
          <button key={t.value} className={`order-tab ${statusFilter === t.value ? 'active' : ''}`} onClick={() => setStatusFilter(t.value)}>{t.label}</button>
        ))}
      </div>
      {orders.length === 0 ? (
        <div className="order-empty">暂无订单</div>
      ) : (
        orders.map((o, i) => {
          const p = pMap.get(o.productId)
          return (
            <div key={o.id} className="order-card" style={{animationDelay:`${i*0.05}s`}}>
              <div className="order-card-header">
                <span>订单 #{o.id}</span>
                <span className={`order-status-badge ${o.status.toLowerCase()}`}>
                  {{UNPAID:'待支付',PAID:'待发货',SHIPPED:'待收货',RECEIVED:'已完成',CANCELLED:'已取消'}[o.status] || o.status}
                </span>
              </div>
              <div className="order-card-body">
                <span className="oci">{getIcon(p?.name||'')}</span>
                <div className="order-card-info">
                  <div className="order-card-name">{p?.name || `商品 #${o.productId}`}</div>
                  <div className="order-card-meta">x{o.quantity} · {new Date(o.createdAt).toLocaleString('zh-CN')}</div>
                </div>
                <div className="order-card-amount">¥{o.amount.toLocaleString()}</div>
              </div>
              <div className="order-card-actions">
                {o.status === 'UNPAID' && <RippleBtn className="btn-primary btn-sm" onClick={() => {}}>去支付</RippleBtn>}
                {o.status === 'UNPAID' && <RippleBtn className="btn-outline btn-sm" onClick={async () => { try { await api(`/api/orders/${o.id}/cancel`,{method:'POST'}); setOrders(await fetchOrders(statusFilter||undefined)) } catch {} }}>取消订单</RippleBtn>}
                {o.status === 'SHIPPED' && <RippleBtn className="btn-primary btn-sm" onClick={async () => { try { await api(`/api/orders/${o.id}/receive`,{method:'POST'}); setOrders(await fetchOrders(statusFilter||undefined)); onToast('success','已确认收货') } catch {} }}>确认收货</RippleBtn>}
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}

function MePage({ onToast }: { onToast: (t:string,m:string)=>void }) {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [addresses, setAddresses] = useState<UserAddress[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<UserAddress|null>(null)
  const [form, setForm] = useState({receiverName:'',phone:'',province:'',city:'',district:'',detailAddress:'',isDefault:false})

  useEffect(() => { fetchAddresses().then(setAddresses) }, [])

  const openNew = () => {
    setEditing(null); setForm({receiverName:'',phone:'',province:'',city:'',district:'',detailAddress:'',isDefault:false}); setShowForm(true)
  }

  const save = async () => {
    try {
      const url = editing ? `/api/addresses/${editing.id}` : '/api/addresses'
      const method = editing ? 'PUT' : 'POST'
      const r = await api(url, { method, body:JSON.stringify(form) }); const j = await r.json()
      if (j.success) { onToast('success', editing ? '更新成功' : '添加成功'); setShowForm(false); fetchAddresses().then(setAddresses) }
      else onToast('error', j.message)
    } catch { onToast('error', '保存失败') }
  }

  const del = async (id: number) => {
    try {
      const r = await api(`/api/addresses/${id}`, { method:'DELETE' }); const j = await r.json()
      if (j.success) { onToast('success', '已删除'); fetchAddresses().then(setAddresses) }
      else onToast('error', j.message)
    } catch { onToast('error', '删除失败') }
  }

  return (
    <div className="page-me">
      <div className="page-header"><h2>👤 个人中心</h2></div>

      <div className="me-profile">
        <div className="me-avatar">👤</div>
        <div className="me-info">
          <div className="me-name">{user.username}</div>
          <div className="me-email">{user.email}</div>
        </div>
      </div>

      <div className="me-section">
        <div className="me-section-title">📍 收货地址</div>
        {addresses.map(a => (
          <div key={a.id} className="me-addr-card">
            <div className="me-addr-info">
              <div className="me-addr-name">{a.receiverName} <span>{a.phone}</span></div>
              <div className="me-addr-detail">{a.province} {a.city} {a.district} {a.detailAddress}</div>
              {a.isDefault && <span className="addr-tag">默认</span>}
            </div>
            <div className="me-addr-actions">
              <RippleBtn className="btn-outline btn-xs" onClick={() => { setEditing(a); setForm({receiverName:a.receiverName,phone:a.phone,province:a.province,city:a.city,district:a.district,detailAddress:a.detailAddress,isDefault:a.isDefault}); setShowForm(true) }}>编辑</RippleBtn>
              <RippleBtn className="btn-danger btn-xs" onClick={() => del(a.id)}>删除</RippleBtn>
            </div>
          </div>
        ))}
        <RippleBtn className="btn-outline btn-sm" onClick={openNew} style={{marginTop:12,width:'100%'}}>+ 新增地址</RippleBtn>
      </div>

      {showForm && (
        <div className="addr-form-overlay" onClick={() => setShowForm(false)}>
          <div className="addr-form" onClick={e => e.stopPropagation()}>
            <h3>{editing ? '编辑地址' : '添加地址'}</h3>
            {['receiverName','phone','province','city','district','detailAddress'].map(f => (
              <div key={f} className="form-group">
                <label>{ {receiverName:'收件人',phone:'手机号',province:'省',city:'市',district:'区',detailAddress:'详细地址'}[f] }</label>
                <input value={(form as any)[f]} onChange={e => setForm(p => ({...p,[f]:e.target.value}))} />
              </div>
            ))}
            <label><input type="checkbox" checked={form.isDefault} onChange={e => setForm(p => ({...p,isDefault:e.target.checked}))} /> 设为默认</label>
            <RippleBtn className="btn-primary" onClick={save} style={{marginTop:12}}>保存</RippleBtn>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main App ──
export default function App() {
  const [token, setToken] = useState<string|null>(() => localStorage.getItem('token'))
  const [user, setUser] = useState<User|null>(() => {
    const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null
  })
  const [page, setPage] = useState<Page>('home')
  const [selectedProduct, setSelectedProduct] = useState<Product|null>(null)
  const [payOrderId, setPayOrderId] = useState<number|null>(null)
  const [toasts, setToasts] = useState<{id:number;type:string;message:string}[]>([])

  const toast = useCallback((type: string, message: string) => {
    const id = ++toastId; setToasts(prev => [...prev, {id,type,message}])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000)
  }, [])

  const login = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken); localStorage.setItem('user', JSON.stringify(newUser))
    setToken(newToken); setUser(newUser)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token'); localStorage.removeItem('user')
    setToken(null); setUser(null)
  }, [])

  useEffect(() => {
    const handler = (e: any) => setPage(e.detail)
    window.addEventListener('navigate', handler)
    return () => window.removeEventListener('navigate', handler)
  }, [])

  const navTo = (p: Page) => { setPage(p); window.scrollTo({top:0,behavior:'smooth'}) }

  if (!token || !user) {
    return <LoginPage login={login} />
  }

  const tabs = [
    { key: 'home', label: '🏠 首页' },
    { key: 'cart', label: '🛒 购物车' },
    { key: 'orders', label: '📋 订单' },
    { key: 'me', label: '👤 我的' },
  ] as const

  const cartCountBadge = 0 // will be refreshed

  return (
    <AuthCtx.Provider value={{token,user,login,logout}}>
      <div className="app">
        <Toast toasts={toasts} />

        {/* Desktop Top Nav */}
        <div className="desktop-nav">
          <div className="desktop-nav-inner">
            <div className="desktop-nav-logo" onClick={() => navTo('home')}>闪电商城</div>
            <div className="desktop-nav-links">
              {tabs.map(t => (
                <button key={t.key} className={`desktop-nav-item ${page === t.key ? 'active' : ''}`} onClick={() => navTo(t.key as Page)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Bottom Nav */}
        <div className="bottom-nav">
          {tabs.map(t => (
            <button key={t.key} className={`nav-item ${page === t.key ? 'active' : ''}`} onClick={() => navTo(t.key as Page)}>
              <span className="nav-icon">{t.label.split(' ')[0]}</span>
              <span className="nav-label">{t.label.split(' ')[1]}</span>
            </button>
          ))}
        </div>

        <div className="main-content">
          {page === 'home' && <HomePage onToast={toast} onViewProduct={p => { setSelectedProduct(p); navTo('product') }} onBuyNow={async (p) => { await api('/api/cart', { method:'POST', body:JSON.stringify({productId:p.id}) }); navTo('cart') }} />}
          {page === 'product' && selectedProduct && <ProductDetail product={selectedProduct} onBack={() => navTo('home')} onToast={toast} onBuyNow={async (p) => { await api('/api/cart', { method:'POST', body:JSON.stringify({productId:p.id}) }); navTo('cart') }} />}
          {page === 'cart' && <CartPage onToast={toast} onCheckout={() => navTo('checkout')} />}
          {page === 'checkout' && <CheckoutPage onToast={toast} onBack={() => navTo('cart')} onPay={orderId => { setPayOrderId(orderId); navTo('pay') }} />}
          {page === 'pay' && <PayPage onToast={toast} onBack={() => navTo('orders')} onDone={() => navTo('home')} />}
          {page === 'orders' && <OrdersPage onToast={toast} />}
          {page === 'me' && <MePage onToast={toast} />}
        </div>
      </div>
    </AuthCtx.Provider>
  )
}

// ── Login Page (standalone) ──
function LoginPage({ login }: { login: (t:string,u:User)=>void }) {
  const [mode, setMode] = useState<'login'|'register'>('login')
  const [form, setForm] = useState({username:'',password:'',email:''})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setBusy(true)
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register'
      const body: Record<string,string> = { username: form.username, password: form.password }
      if (mode === 'register') body.email = form.email
      const res = await api(endpoint, { method:'POST', body:JSON.stringify(body) }); const json = await res.json()
      if (json.success) login(json.data.token, json.data.user)
      else setError(json.message)
    } catch { setError('网络错误') }
    finally { setBusy(false) }
  }

  return (
    <div className="login-page">
      <div className="login-box">
        <div className="login-logo">闪电商城</div>
        <p className="login-sub">{mode === 'login' ? '欢迎回来' : '注册新账号'}</p>
        {error && <div className="login-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label>用户名</label>
            <input value={form.username} onChange={e => setForm(f => ({...f, username: e.target.value}))} placeholder="输入用户名" />
          </div>
          {mode === 'register' && (
            <div className="form-group">
              <label>邮箱</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} placeholder="your@email.com" />
            </div>
          )}
          <div className="form-group">
            <label>密码</label>
            <input type="password" value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))} placeholder="至少6位" />
          </div>
          <RippleBtn type="submit" className="btn-primary btn-lg" disabled={busy} style={{width:'100%'}}>
            {busy ? '处理中...' : mode === 'login' ? '登录' : '注册'}
          </RippleBtn>
        </form>
        <p className="login-link">
          {mode === 'login' ? (
            <>还没有账号？<a onClick={() => { setMode('register'); setError('') }}>立即注册</a></>
          ) : (
            <>已有账号？<a onClick={() => { setMode('login'); setError('') }}>去登录</a></>
          )}
        </p>
      </div>
    </div>
  )
}
