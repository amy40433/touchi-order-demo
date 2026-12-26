<template>
  <div class="admin-app">
    <aside class="admin-sidebar">
      <a href="/" class="admin-brand">
        <h1 class="demo-logo">甜點訂購網站</h1>
        <!-- <img alt="logo" :src="logo" /> -->
        <small>ADMIN ｜ 管理後台</small>
      </a>
      <!-- 手機版 MENU / CLOSE：同一按鈕控制三條線變為 X，參照作品集的互動寫法。 -->
      <button type="button" class="rwd-btn" :class="{ 'rwd-bar-on': MenuOpen }" :aria-expanded="MenuOpen"
        aria-controls="admin-menu" :aria-label="MenuOpen ? '關閉管理選單' : '開啟管理選單'" @click="toggleRwdMenu">
        <span class="rwd-menu" aria-hidden="true">
          <i class="bar1" :class="{ 'bar1-on': MenuOpen }"></i>
          <i class="bar2" :class="{ 'bar2-on': MenuOpen }"></i>
          <i class="bar3" :class="{ 'bar3-on': MenuOpen }"></i>
        </span>
        <span class="rwd-btn-label">{{ MenuOpen ? 'CLOSE' : 'MENU' }}</span>
      </button>
      <div class="admin-nav admin-desktop-nav">
        <button v-for="m in menu" :key="m.id" type="button" :class="{ active: page === m.id }"
          @click="page = m.id; selectedId = ''">
          <i class="fa" :class="m.icon" aria-hidden="true"></i>
          <span>{{ m.label }}</span>
        </button>
      </div>
      <div class="admin-sidebar-bottom">
        <a href="/" target="_blank" rel="noopener noreferrer">↗ 開啟前台訂購表單</a>
        <button type="button" class="admin-signout" @click="emit('logout')">登出管理後台</button>
      </div>
    </aside>
    <Transition name="admin-menu-fade">
      <div v-if="MenuOpen" id="admin-menu" class="admin-menu-overlay" role="presentation" @click.self="closeMenu">
        <nav class="admin-menu-panel" aria-label="管理後台手機選單">
          <a href="/" class="admin-brand">
            <h1 class="demo-logo">甜點訂購網站</h1>
            <small>ADMIN ｜ 管理後台</small>
          </a>
          <div class="admin-menu-links">
            <button v-for="m in menu" :key="m.id" type="button" :class="{ active: page === m.id }"
              @click="selectPage(m.id)">
              <i class="fa" :class="m.icon" aria-hidden="true"></i>
              <span>{{ m.label }}</span>
            </button>
          </div>
          <a class="admin-menu-frontend" href="/" target="_blank" rel="noopener noreferrer" @click="closeMenu">↗
            開啟前台訂購表單</a>
          <button type="button" class="admin-signout admin-menu-signout" @click="emit('logout')">登出管理後台</button>
        </nav>
      </div>
    </Transition>
    <main class="admin-main">
      <header class="admin-header">
        <div><small>TOU CHI DESSERT｜ADMIN</small>
          <h1>{{menu.find(m => m.id === page)?.label}}</h1>
        </div>
        <div class="admin-header-right">
          <button v-if="page === 'products'" class="admin-light-btn" @click="sizeModal = true">尺寸管理</button>
          <button v-if="page === 'products'" class="add-btn" @click="addCategory">＋ 新增商品分類</button>
          <div v-if="page === 'options'" class="item-menu-wrap"><button class="add-btn"
              @click="toggleMenu('new-addon')">＋ 新增加購選項</button>
            <div v-if="openMenu === 'new-addon'" class="admin-popmenu addon-type-menu"><button
                v-for="kind in addonKinds" :key="kind.id" @click="addAddonGroup(kind.id)">{{ kind.label }}</button>
            </div>
          </div>
          <button v-if="page === 'shipping'" class="add-btn" @click="addShipping">＋ 新增運費</button>
          <button v-if="page === 'payments'" class="add-btn" @click="addPaymentMethod">＋ 新增付款方式</button>
          <button v-if="page === 'promos'" class="admin-light-btn" @click="discountOrderOpen = true">優惠活動順序</button>
          <button v-if="page === 'promos'" class="add-btn" @click="addPromo">＋ 新增優惠活動</button>
          <a v-if="page === 'builder'" class="admin-light-btn" href="/" target="_blank">前台預覽 ↗</a>
          <button v-if="page === 'builder'" class="add-btn" @click="addStep">＋ 新增步驟</button>
        </div>
      </header>
      <div v-if="banner" class="admin-banner">{{ banner }} <button @click="banner = ''">✕</button></div>
      <!-- 總覽頁面 -->
      <template v-if="page === 'overview'">
        <div class="admin-stats">
          <div class="admin-stat" v-for="s in overviewStats" :key="s.label">
            <small>{{ s.label }}</small>
            <div>
              <strong>{{ s.value }}</strong>
              <span>{{ s.unit }}</span>
            </div>

          </div>
        </div>
        <section class="admin-panel overview">
          <div class="admin-panel-head">
            <div>
              <h2>最近訂單</h2>
              <p>快速掌握需要確認的訂單。</p>
            </div><button class="admin-light-btn" @click="page = 'orders'">查看全部 →</button>
          </div>
          <div class="admin-table-scroll">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>訂單編號</th>
                  <th>客人</th>
                  <th>希望日期</th>
                  <th>取貨方式</th>
                  <th>狀態</th>
                  <th>金額</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="o in store.orders.slice(0, 6)" :key="o.id" @click="openOrderDetails(o)"
                  class="click-row">
                  <td data-label="訂單編號">{{ o.id }}</td>
                  <td data-label="客人">{{ o.name }}</td>
                  <td data-label="希望日期">{{ o.date }}</td>
                  <td data-label="取貨方式">{{ shippingText(o.shipping) }}</td>
                  <td data-label="狀態">
                    <span class="order-chip" :class="`order-status-${o.orderStatus || 'unknown'}`">
                      {{ statusText(o.orderStatus) }}
                    </span>
                  </td>
                  <td data-label="金額">NT$ {{ money(o.total) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <section class="admin-panel">
          <h2>系統狀態</h2>
          <p>訂單與網站設定透過 Firebase 同步，請留意下方雲端同步狀態。</p>
        </section>
      </template>
      <!-- 訂單管理頁面 -->
      <template v-if="page === 'orders'">
        <section class="admin-panel order-manage">
          <div class="admin-panel-head">
            <div class="all-order">
              <h2>全部訂單</h2>
            </div>
            <div class="admin-header-actions">
              <span class="admin-soft-count">訂單共 {{ filteredOrders.length }} 筆</span>
              <button type="button" class="add-btn" @click="startManualOrder">＋ 手動新增訂單</button>
            </div>
          </div>
          <div class="admin-toolbar">
            <input v-model="search" placeholder="搜尋訂單編號、姓名、LINE、電話" />
            <div>            <select v-model="orderFilter">
              <option value="all">所有訂單狀態</option>
              <option v-for="s in orderStatuses" :value="s.value" :key="s.value">{{ s.label }}</option>
            </select><select v-model="paymentFilter">
              <option value="all">所有付款狀態</option>
              <option v-for="s in paymentStatuses" :value="s.value" :key="s.value">{{ s.label }}</option>
            </select></div>

          </div>
          <div class="admin-table-scroll">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>訂單編號</th>
                  <th>訂購人</th>
                  <th>希望日期</th>
                  <th>取貨方式</th>
                  <th>訂單狀態</th>
                  <th>付款狀態</th>
                  <th>金額</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="o in filteredOrders" :key="o.id" class="click-row"
                  :class="{ 'selected-row': selectedId === o.id }" @click="openOrderDetails(o)">
                  <td data-label="訂單編號">{{ o.id }}</td>
                  <td data-label="訂購人">
                    <strong>{{ o.name }}</strong>
                  </td>
                  <td data-label="希望日期">{{ o.date }}</td>
                  <td data-label="取貨方式">{{ shippingText(o.shipping) }}</td>
                  <td data-label="訂單狀態">
                    <span class="order-chip" :class="`order-status-${o.orderStatus || 'unknown'}`">
                      {{ statusText(o.orderStatus) }}
                    </span>
                  </td>
                  <td data-label="付款狀態">
                    <span class="payment-chip" :class="`payment-status-${o.paymentStatus || 'unknown'}`">
                      {{ paymentText(o.paymentStatus) }}
                    </span>
                  </td>
                  <td data-label="金額">NT$ {{ money(o.total) }}</td>
                </tr>
              </tbody>
            </table>
            <p v-if="!filteredOrders.length" class="admin-empty">找不到符合條件的訂單。</p>
          </div>
        </section>
        <section ref="orderDetailsRef" class="admin-panel order-details" v-if="selectedOrder">
          <div class="admin-panel-head">
            <div>
              <h2>訂單詳情</h2>
              <p>成立時間：{{ formatOrderDate(selectedOrder.createdAt) }}</p>
              <p class="order-number">訂單編號：{{ selectedOrder.id }}</p>

            </div>
            <button class="close-btn" @click="selectedId = ''">
              ✕</button>
          </div>
          <div class="admin-details-grid">
            <div>
              <h3>客人資料</h3>
              <p>姓名：{{ selectedOrder.name }}</p>
              <p>電話：{{ selectedOrder.phone }}</p>
              <p>LINE：{{ selectedOrder.line }}</p>
              <p>取貨方式：{{ shippingText(selectedOrder.shipping) }}</p>
              <p>希望日期：{{ selectedOrder.date }}</p>
              <p v-if="selectedOrder.shipping === 'delivery'">地址：{{ selectedOrder.address }}</p>
              <p>備註：{{ selectedOrder.note || '無' }}</p>
            </div>
            <div>
              <h3>商品與加購</h3>
              <p v-for="(i, index) in selectedOrder.items" :key="index">{{ sizeLabel(i.sizeId, i.size) }} {{ i.name }} ×
                {{ i.quantity }}　NT$ {{ money(i.price * i.quantity) }}</p>
              <template v-if="selectedOrder.addons?.length">
                <p v-for="(addon, ai) in selectedOrder.addons" :key="'addon-' + ai">
                  {{ addon.title || addon.group || '加購' }}：{{ addon.name }}
                  <span v-if="addon.price">（NT$ {{ money(addon.price) }}）</span>
                </p>
              </template>
              <template v-else>
                <p>蠟燭：{{ selectedOrder.candle || '無' }}</p>
                <p>餐盤：{{ selectedOrder.plates || 0 }} 組</p>
              </template>
              <p v-for="(answer, fieldId) in (selectedOrder.custom || {})" :key="'field-' + fieldId">
                {{ store.fields.find(f => f.id === fieldId)?.title || fieldId }}：
                {{ Array.isArray(answer) ? answer.join('、') : answer }}
              </p>
              <p>付款方式：{{ selectedOrder.paymentMethodName || '未記錄（舊訂單）' }}</p>
              <p>優惠：{{ selectedOrder.promoCode || '自動活動／無優惠碼' }}</p>
              <p v-for="(g, gi) in (selectedOrder.giftItems || [])" :key="gi">🎁 {{ sizeLabel(g.sizeId, g.size) }} {{
                g.name }}
                × {{ g.quantity }}（免費）</p>
              <p class="price-total">訂單金額：NT$ {{ money(selectedOrder.total) }}</p>
            </div>
          </div>
          <div class="order-toolbar">
            <div>
              <label>訂單狀態
                <select v-model="selectedOrder.orderStatus">
                  <option v-for="s in orderStatuses" :key="s.value" :value="s.value">{{ s.label }}
                  </option>
                </select>
              </label>
              <label>付款狀態
                <select v-model="selectedOrder.paymentStatus">
                  <option v-for="s in paymentStatuses" :key="s.value" :value="s.value">{{ s.label }}
                  </option>
                </select>
              </label>
            </div>

            <div class="order-detail-actions">
              <button class="admin-light-btn" @click="copyOrder(selectedOrder)">複製訂單資訊</button>

              <button class="add-btn" type="button" @click="startEditOrder(selectedOrder)">編輯訂單</button>
              <!-- 下方移除class danger-outline-button  -->
              <button type="button" class="delete-text-btn ml10" @click="deleteOrder(selectedOrder)" title="刪除訂單"><i
                  class="fa fa-trash-o" aria-hidden="true"></i> 刪除訂單</button>
            </div>

          </div>
        </section>
      </template>
      <!-- 每周製作統計頁面 -->
      <template v-if="page === 'production'">
        <section class="admin-panel week-production">
          <div class="admin-panel-head">
            <div>
              <h2>每週製作統計</h2>
            </div><button class="admin-light-btn" @click="copyProduction">複製製作數量</button>
          </div>
          <label class="admin-field"><span>選擇到貨週次</span><select v-model="selectedWeek">
              <option v-for="w in weeks" :key="w.key" :value="w.key">{{ w.text }}</option>
            </select></label>
          <div class="admin-stats admin-production-stats">
            <div class="admin-stat">
              <small>訂單數</small>
              <div>
                <strong>{{ weeklyOrders.length }}</strong>
                <span>筆</span>
              </div>
            </div>
            <div v-for="sz in store.sizes" :key="sz.id" class="admin-stat">
              <small>{{ sz.name }}</small>
              <div>
                <strong>{{ sizeSum(sz.id) }}</strong>
                <span>顆</span>
              </div>
              <span>（含贈品）</span>
            </div>
          </div>
          <div class="admin-shipping-count">
            <div>
              <span><i class="fa fa-handshake-o" aria-hidden="true"></i> 面交／自取</span>
              <strong>{{ pickupOrders }} 筆</strong>
            </div>
            <div>
              <span><i class="fa fa-truck" aria-hidden="true"></i> 黑貓冷藏宅配</span>
              <strong>{{ deliveryOrders }} 筆</strong>
            </div>
          </div>
          <div class="admin-schedule">
            {{ weeklyOrders.length === 0 ? '本週暫無有效訂單' : deliveryOrders > 0 ? '建議星期三製作：本週有宅配，全部蛋糕統一星期三製作。' :
              '建議星期四製作：本週全部為面交／自取。' }}
          </div>
          <h3>各口味製作數量</h3>
          <div class="admin-table-scroll">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>口味</th>
                  <th v-for="sz in store.sizes" :key="sz.id">{{ sz.name }}</th>
                  <th>合計</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in productionRows" :key="r.name">
                  <td data-label="口味">{{ r.name }}</td>
                  <td data-label="尺寸" v-for="sz in store.sizes" :key="sz.id">{{ r.counts[sz.id] || 0 }}</td>
                  <td>{{Object.values(r.counts).reduce((a, b) => a + b, 0)}}</td>
                </tr>
                <tr class="sum-row">
                  <td data-label="總計">總計</td>
                  <td v-for="sz in store.sizes" :key="sz.id">{{ sizeSum(sz.id) }}</td>
                  <td>{{store.sizes.reduce((n, sz) => n + sizeSum(sz.id), 0)}}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="admin-footnote">排除「待確認、已取消」訂單；贈送蛋糕會計入對應尺寸，但客人若尚未指定口味，會列為「贈品（待指定口味）」，確認後再安排製作。</p>
        </section>
      </template>

      <!-- 商品管理頁面：一個分類一個頁籤，每個口味底下共用多個尺寸。 -->
      <template v-if="page === 'products'">
        <div class="category-tabs"><button v-for="(category, ci) in store.categories" :key="category.id" type="button"
            draggable="true"
            :class="{ 'category-tab-active': selectedCategory === category.id, 'drag-over': isDrop('categories', ci), 'category-tab-hidden': category.visible === false }"
            @click="selectedCategory = category.id" @dragstart="startDrag($event, 'categories', ci)"
            @dragover.prevent="hoverRow('categories', ci)" @drop.prevent="dropRow('categories', ci)"
            @dragend="stopDrag">{{ category.name }}</button></div>
        <section v-if="activeCategory" class="admin-panel product-management category-panel"
          :class="{ 'category-is-hidden': activeCategory.visible === false }">
          <div class="manage-rule-header category-header">

            <input class="inline-title" v-model="activeCategory.name" aria-label="直接編輯商品分類名稱" />
            <button class="add-btn" type="button" @click="addProduct">＋ 新增口味</button>
            <div class="item-menu-wrap"><button class="more-btn" type="button"
                @click="toggleMenu('category-' + activeCategory.id)">···</button>
              <div v-if="openMenu === 'category-' + activeCategory.id" class="admin-popmenu">
                <button @click="activeCategory.hideTitle = !activeCategory.hideTitle; openMenu = ''">{{
                  activeCategory.hideTitle ? '顯示前台分類標題' : '隱藏前台分類標題' }}</button>
                <button @click="activeCategory.visible = !activeCategory.visible; openMenu = ''">{{
                  activeCategory.visible ? '隱藏整個分類' : '顯示整個分類' }}</button>
                <button class="danger" @click="deleteCategory">刪除分類</button>
              </div>
            </div>
          </div>
          <div class="category-products">
            <div v-for="(product, i) in categoryProducts" :key="product.id" :data-product-id="product.id"
              class="category-product sortable-row"
              :class="{ 'is-hidden': product.visible === false, 'is-collapsed': !productExpanded(product.id), 'drag-over': isDrop('products', store.products.indexOf(product)) }"
              @dragover.prevent="hoverRow('products', store.products.indexOf(product))"
              @drop.prevent="dropRow('products', store.products.indexOf(product))">
              <button class="sort-handle" draggable="true" type="button" title="拖曳商品"
                @dragstart="startDrag($event, 'products', store.products.indexOf(product))"
                @dragend="stopDrag">⠿</button>
              <div class="product-edit-fields">
                <div class="image-editor">
                  <img :src="resolveAssetImage(product.image)" :alt="product.name" title="點擊編輯圖片"
                    @click="openImage(product)" />
                </div>
                <div class="flavor-fields">
                  <span v-if="!productExpanded(product.id)" class="collapsed-flavor-name">{{ product.name }}</span>
                  <div class="flavor-top">
                    <label>口味名稱<input v-model="product.name" /></label>
                    <label>描述<input v-model="product.description" /></label>
                    <label>標籤（留空不顯示）
                      <input v-model="product.newArrivalLabel" placeholder="例如：最新上市" />
                    </label>
                  </div>

                  <div v-show="productExpanded(product.id)">
                    <div class="variant-title">販售尺寸與價格</div>
                    <div v-for="(variant, vi) in product.variants" :key="variant.id" class="variant-edit-row">
                      <label>尺寸
                        <select :value="variant.sizeId || sizeIdFromValue(variant.size)"
                          @change="changeVariantSize(product, variant, $event.target.value)">
                          <option value="" disabled>請選擇尺寸</option>
                          <option
                            v-for="sz in store.sizes.filter(sz => sz.enabled !== false || sz.id === variant.sizeId)"
                            :key="sz.id" :value="sz.id"
                            :disabled="product.variants.some(other => other !== variant && (other.sizeId || sizeIdFromValue(other.size)) === sz.id)">
                            {{ sz.name }}</option>
                        </select>
                      </label>
                      <label>售價（元）
                        <input type="number" min="0" :value="variant.price ?? ''" placeholder="未設定"
                          @input="variant.price = $event.target.value; variant.enabled = true" />
                      </label>
                      <button class="delete-btn" type="button" title="刪除此尺寸" @click="removeItem(product.variants, vi)">
                        <i class="fa fa-trash-o" aria-hidden="true"></i>
                      </button>
                    </div>
                    <button class="admin-dashed-btn" type="button" @click="addVariant(product)">＋ 新增尺寸</button>
                  </div>
                </div>
              </div>

              <div class="card-actions">
                <div class="item-menu-wrap"><button class="more-btn card-action-button" type="button"
                    aria-label="更多口味設定" @click="toggleMenu('product-' + product.id)">···</button>
                  <div v-if="openMenu === 'product-' + product.id" class="admin-popmenu"><button
                      @click="product.visible = product.visible === false ? true : false; openMenu = ''">{{
                        product.visible === false ? '顯示' : '隱藏' }}</button><button class="danger"
                      @click="removeItem(store.products, store.products.indexOf(product)); openMenu = ''">刪除口味</button>
                  </div>
                </div><button class="collapse-btn" type="button" :aria-expanded="productExpanded(product.id)"
                  :aria-label="productExpanded(product.id) ? '收合口味' : '展開口味'" @click="toggleProduct(product.id)"><svg
                    viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path :d="productExpanded(product.id) ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'" />
                  </svg></button>
              </div>

            </div>
          </div>
        </section>
      </template>

      <!-- 加購獨立管理頁先保留；與表單編輯器 STEP 02 共用同一元件。 -->
      <!-- <template v-if="page === 'options'">
        <AddonEditor :groups="store.addonGroups" @image="openImage" />
      </template> -->
      <!-- 運費設定頁面 -->
      <template v-if="page === 'shipping'">
        <section class="admin-panel clean-management ">
          <div class="admin-edit-list">
            <div v-for="(r, i) in store.shippingRules" :key="r.id" :data-shipping-id="r.id"
              class="manage-rule sortable-row"
              :class="{ 'drag-over': isDrop('shipping', i), 'is-hidden': r.visible === false }"
              @dragover.prevent="hoverRow('shipping', i)" @drop.prevent="dropRow('shipping', i)">
              <div class="manage-title manage-rule-header"><button class="sort-handle" draggable="true"
                  @dragstart="startDrag($event, 'shipping', i)" @dragend="stopDrag">⠿</button><input
                  class="inline-title" v-model="r.label" placeholder="運費名稱" aria-label="運費名稱" />
                <div class="item-menu-wrap"><button class="more-btn card-action-button" aria-label="更多運費設定"
                    @click="toggleMenu('ship-' + r.id)">···</button>
                  <div v-if="openMenu === 'ship-' + r.id" class="admin-popmenu"><button
                      @click="r.visible = r.visible === false ? true : false; openMenu = ''">{{ r.visible === false ?
                        '啟用' : '停用' }}</button><button class="danger"
                      @click="removeItem(store.shippingRules, i); openMenu = ''">刪除運費</button></div>
                </div><button class="collapse-btn card-action-button" type="button"
                  :aria-expanded="cardExpanded('shipping', r.id)"
                  :aria-label="cardExpanded('shipping', r.id) ? '收合運費' : '展開運費'"
                  @click="toggleCard('shipping', r.id)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none"
                    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path :d="cardExpanded('shipping', r.id) ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'" />
                  </svg></button>
              </div>
              <div v-show="cardExpanded('shipping', r.id)" class="shipping-rule-form"><label class="span-all">說明<input
                    v-model="r.description" placeholder="例如六吋兩盒" /></label>
                <div v-for="(range, ri) in shippingRanges(r)" :key="ri" class="range-line"><label>尺寸<select
                      v-model="range.sizeId">
                      <option v-for="sz in store.sizes" :key="sz.id" :value="sz.id">{{ sz.name }}</option>
                    </select></label><label>最少<input type="number" min="0"
                      v-model.number="range.min" /></label><label>最多<input type="number" min="0"
                      :value="range.max ?? ''" placeholder="不限"
                      @input="range.max = $event.target.value === '' ? null : Number($event.target.value)" /></label><button
                    class="delete-btn" type="button" @click="r.sizeRanges.splice(ri, 1)"><i class="fa fa-trash-o"
                      aria-hidden="true"></i></button></div>
                <button type="button" class="admin-dashed-btn span-all" @click="addShippingRange(r)">＋ 新增尺寸條件</button>
                <label>運費（0＝免運）<input type="number" min="0" v-model.number="r.fee" /></label>
              </div>
            </div>
            <div class="drop-end" :class="{ 'drag-over': isDrop('shipping', store.shippingRules.length) }"
              @dragover.prevent="hoverRow('shipping', store.shippingRules.length)"
              @drop.prevent="dropRow('shipping', store.shippingRules.length)">拖曳運費到最後</div>
          </div>
        </section>
      </template>

      <!-- 付款方式管理沿用優惠活動的共用卡片與拖曳。 -->
      <template v-if="page === 'payments'">
        <section class="admin-panel clean-management">
          <div class="admin-edit-list">
            <div v-for="(method, i) in store.paymentMethods" :key="method.id" :data-payment-id="method.id"
              class="manage-rule sortable-row"
              :class="{ 'drag-over': isDrop('payments', i), 'is-hidden': method.enabled === false }"
              @dragover.prevent="hoverRow('payments', i)" @drop.prevent="dropRow('payments', i)">
              <div class="manage-title manage-rule-header">
                <button type="button" class="sort-handle" draggable="true" aria-label="拖曳付款方式"
                  @dragstart="startDrag($event, 'payments', i)" @dragend="stopDrag">⠿</button>
                <input class="inline-title" v-model="method.title" placeholder="付款方式名稱" aria-label="付款方式名稱" />
                <span class="promo-status">{{ paymentMethodStatus(method) }}</span>
                <div class="item-menu-wrap">
                  <button type="button" class="more-btn card-action-button" aria-label="更多付款方式設定"
                    @click="toggleMenu('payment-' + method.id)">···</button>
                  <div v-if="openMenu === 'payment-' + method.id" class="admin-popmenu">
                    <button type="button" @click="togglePaymentEnabled(method); openMenu = ''">{{ method.enabled ? '停用'
                      : '啟用' }}</button>
                    <button type="button" class="danger" @click="removePaymentMethod(i); openMenu = ''">刪除付款方式</button>
                  </div>
                </div>
                <button type="button" class="collapse-btn card-action-button"
                  :aria-expanded="cardExpanded('payments', method.id)"
                  :aria-label="cardExpanded('payments', method.id) ? '收合付款方式' : '展開付款方式'"
                  @click="toggleCard('payments', method.id)">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path :d="cardExpanded('payments', method.id) ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'" />
                  </svg>
                </button>
              </div>
              <div v-show="cardExpanded('payments', method.id)" class="payment-rule-form">
                <label>付款類型<select v-model="method.type" @change="onPaymentTypeChange(method)">
                    <option value="manual">手動付款</option>
                    <option value="online">線上金流</option>
                  </select></label>
                <div v-if="method.type === 'manual'" class="payment-picture-field">
                  <span>付款圖片（選填）</span>
                  <input :id="'payment-picture-' + method.id" type="file" accept="image/png,image/jpeg,image/webp"
                    class="file-upload-hidden" @change="uploadPaymentImage($event, method)" />
                  <div class="payment-picture-actions">
                    <label :for="'payment-picture-' + method.id" class="upload-btn payment-picture-upload">
                      <i class="fa fa-upload" aria-hidden="true"></i>
                      {{ method.paymentImage ? '更換圖片' : '上傳圖片' }}
                    </label>
                    <!-- <button v-if="method.paymentImage" type="button" class="delete-text-btn"
                      @click="method.paymentImage = ''">移除圖片</button> -->
                  </div>
                  <div class="payment-picture-preview-wrap">
                    <button v-if="method.paymentImage" type="button" aria-label="刪除" class="delete-btn ml10"
                      @click="method.paymentImage = ''"><i class="fa fa-trash-o"></i></button>
                    <div>
                      <img v-if="method.paymentImage" :src="method.paymentImage" class="payment-picture-preview"
                        alt="付款 QR Code 預覽" />
                    </div>
                  </div>

                </div>
                <label v-if="method.type === 'online'">金流服務商<select v-model="method.provider"
                    @change="method.enabled = false">
                    <option value="jkopay">街口支付</option>
                    <option value="linepay">LINE Pay</option>
                  </select></label>
                <div v-if="method.type === 'online'" class="payment-connect-status" role="status">
                  <strong>API 串接狀態：尚未串接</strong>
                  <span>需先完成安全後端 API 及交易驗證，才能讓客人直接付款。請勿在後台輸入金鑰。</span>
                </div>
                <label class="span-all">備註說明<textarea v-model="method.note" rows="2"
                    placeholder="顯示在前台付款方式下方的說明"></textarea></label>
              </div>
            </div>
            <div class="drop-end" :class="{ 'drag-over': isDrop('payments', store.paymentMethods.length) }"
              @dragover.prevent="hoverRow('payments', store.paymentMethods.length)"
              @drop.prevent="dropRow('payments', store.paymentMethods.length)">拖曳付款方式到最後</div>
          </div>
        </section>
        <section class="admin-panel payment-instructions-editor">
          <h2>付款方式下方說明</h2>
          <p>此處控制前台付款方式選項下方的說明。「訂單後續如何確認？」仍在表單編輯器 STEP 04。</p>
          <div class="payment-rule-form">
            <label>說明標題<input v-model="store.paymentInstructionsTitle" /></label>
            <label class="span-all">說明內容<textarea v-model="store.paymentInstructionsText" rows="3"></textarea></label>
          </div>
        </section>
      </template>
      <!-- 優惠活動頁面 -->
      <template v-if="page === 'promos'">
        <section class="admin-panel clean-management">
          <div class="admin-edit-list">
            <div v-for="(r, i) in store.promoRules" :key="r.id || r.code" :data-promo-id="r.id"
              class="manage-rule sortable-row"
              :class="{ 'drag-over': isDrop('promos', i), 'is-hidden': r.enabled === false }"
              @dragover.prevent="hoverRow('promos', i)" @drop.prevent="dropRow('promos', i)">
              <div class="manage-title manage-rule-header"><button class="sort-handle" draggable="true"
                  @dragstart="startDrag($event, 'promos', i)" @dragend="stopDrag">⠿</button><input class="inline-title"
                  v-model="r.title" placeholder="優惠活動名稱" aria-label="優惠標題" /><span class="promo-status">{{ promoState(r)
                  }}</span>
                <div class="item-menu-wrap"><button class="more-btn card-action-button" aria-label="更多優惠設定"
                    @click="toggleMenu('promo-' + i)">···</button>
                  <div v-if="openMenu === 'promo-' + i" class="admin-popmenu"><button
                      @click="r.enabled = r.enabled === false ? true : false; openMenu = ''">{{ r.enabled === false ?
                        '啟用' : '停用' }}</button><button class="danger"
                      @click="removeItem(store.promoRules, i); openMenu = ''">刪除優惠</button></div>
                </div><button class="collapse-btn card-action-button" type="button"
                  :aria-expanded="cardExpanded('promos', r.id)"
                  :aria-label="cardExpanded('promos', r.id) ? '收合優惠' : '展開優惠'" @click="toggleCard('promos', r.id)"><svg
                    viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path :d="cardExpanded('promos', r.id) ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'" />
                  </svg></button>
              </div>
              <div v-show="cardExpanded('promos', r.id)" class="admin-rule-grid promo-form-layout promo-edit-grid">
                <label>優惠碼（可留空）<input v-model="r.code" placeholder="選填" /></label>
                <div class="promo-apply-field">
                  <label>優惠套用方式<select v-model="r.autoApply" :disabled="['special', 'combo'].includes(r.conditionType)">
                      <option :value="false">輸入優惠碼</option>
                      <option :value="true">符合條件自動套用</option>
                    </select></label>
                  <label v-if="r.autoApply === false && !['special', 'combo'].includes(r.conditionType)"
                    class="promo-replace-check"><input type="checkbox"
                      v-model="r.replaceOtherPromos" /><span>套用此優惠碼時，取代其他優惠活動</span></label>
                </div>
                <label>優惠觸發條件<select v-model="r.conditionType" @change="onPromoConditionChange(r)">
                    <option value="amount">滿指定金額</option>
                    <option value="quantity">尺寸與盒數</option>
                    <option value="special">指定商品限時特價</option>
                    <option value="combo">A+B 任選組合價</option>
                  </select></label>
                <template v-if="r.conditionType === 'special'">
                  <div class="span-all"><label>優惠內容<input value="指定商品限時特價" disabled /></label></div>
                  <div class="span-all special-price-list">
                    <div v-for="(item, idx) in (r.specialItems || [])" :key="idx" class="special-price-row">
                      <label>指定商品／尺寸<select v-model="item.skuId">
                          <option value="">請選擇</option>
                          <option v-for="v in availableSkuOptions" :key="v.id" :value="v.id">{{ v.label }}</option>
                        </select></label>
                      <label>原價（元）<input :value="skuPrice(item.skuId)" disabled /></label>
                      <label>特價（元）<input type="number" min="0" v-model.number="item.salePrice" /></label>
                      <button class="delete-btn" type="button" @click="r.specialItems.splice(idx, 1)"
                        aria-label="移除特價品項"><i class="fa fa-trash-o"></i></button>
                    </div>
                    <button type="button" class="admin-dashed-btn"
                      @click="(r.specialItems ||= []).push({ skuId: '', salePrice: '' })">＋ 新增特價商品</button>
                  </div>
                </template>
                <template v-else-if="r.conditionType === 'combo'">
                  <div class="span-all combo-price-settings">
                    <label>優惠內容<input value="A+B 任選組合價" disabled /></label>
                    <label class="combo-repeat-check"><input type="checkbox"
                        v-model="r.comboRepeat" /><span>符合倍數時，重複套用組合價</span></label>
                    <label>組合價（元）<input type="number" min="0" v-model.number="r.comboPrice" /></label>
                  </div>
                  <div class="span-all combo-group-grid">
                    <div class="combo-group-box"><strong>A 組｜任選一顆</strong>
                      <div v-for="group in comboSkuGroups" :key="'a' + group.id" class="combo-size-group">
                        <h4>{{ group.name }}</h4><label v-for="v in group.items" :key="'a' + v.id"
                          class="gift-flavor-choice"><input type="checkbox" :checked="(r.comboA || []).includes(v.id)"
                            @change="toggleComboSku(r, 'comboA', v.id, $event.target.checked)" /><span>{{ v.name
                            }}</span></label>
                      </div>
                    </div>
                    <div class="combo-group-box"><strong>B 組｜任選一顆</strong>
                      <div v-for="group in comboSkuGroups" :key="'b' + group.id" class="combo-size-group">
                        <h4>{{ group.name }}</h4><label v-for="v in group.items" :key="'b' + v.id"
                          class="gift-flavor-choice"><input type="checkbox" :checked="(r.comboB || []).includes(v.id)"
                            @change="toggleComboSku(r, 'comboB', v.id, $event.target.checked)" /><span>{{ v.name
                            }}</span></label>
                      </div>
                    </div>
                  </div>
                </template>
                <template v-else-if="r.conditionType === 'amount' && r.benefitType !== 'gift'">
                  <label>優惠內容<select v-model="r.benefitType">
                      <option value="fixed">固定金額</option>
                      <option value="percent">百分比折</option>
                      <option value="gift">贈送商品／贈品</option>
                    </select></label>
                  <div class="span-all promo-tier-list">
                    <div v-for="(t, ti) in promoTiers(r)" :key="ti" class="promo-tier-row">
                      <label>滿額（元）<input type="number" min="0" v-model.number="t.minSubtotal" /></label>
                      <label>{{ r.benefitType === 'fixed' ? '折扣金額（元）' : '支付比例（％）' }}<input type="number" min="0"
                          :max="r.benefitType === 'percent' ? 100 : undefined" v-model.number="t.amount"
                          v-if="r.benefitType === 'fixed'" /><input v-else type="number" min="0" max="100"
                          v-model.number="t.discountRate" /></label>
                      <button class="delete-btn" type="button" @click="r.tiers.splice(ti, 1)" aria-label="刪除"><i
                          class="fa fa-trash-o"></i></button>
                    </div>
                    <button class="admin-dashed-btn" type="button" @click="addPromoTier(r)">＋ 新增滿額門檻</button>
                  </div>
                </template>
                <template v-else-if="r.conditionType === 'quantity' && ['percent', 'fixed'].includes(r.benefitType)">
                  <label>優惠內容<select v-model="r.benefitType">
                      <option value="percent">百分比折</option>
                      <option value="gift">贈送商品／贈品</option>
                    </select></label>
                  <div class="span-all promo-tier-list">
                    <div v-for="(t, ti) in promoTiers(r)" :key="ti" class="promo-tier-row">
                      <label>購買尺寸<select v-model="t.sizeId">
                          <option v-for="sz in store.sizes" :key="sz.id" :value="sz.id">{{ sz.name }}</option>
                        </select></label>
                      <label>滿盒<input type="number" min="1" v-model.number="t.min" /></label>
                      <label>{{ r.benefitType === 'fixed' ? '折扣金額（元）' : '支付比例（％）' }}<input
                          v-if="r.benefitType === 'fixed'" type="number" min="0" v-model.number="t.amount" /><input
                          v-else type="number" min="0" max="100" v-model.number="t.discountRate" /></label>
                      <button class="delete-btn" type="button" @click="r.tiers.splice(ti, 1)" aria-label="刪除"><i
                          class="fa fa-trash-o"></i></button>
                    </div>
                    <button class="admin-dashed-btn" type="button" @click="addPromoTier(r)">＋ 新增盒數門檻</button>
                  </div>
                </template>
                <template v-else>
                  <!-- 滿指定金額：優惠內容 / 滿額 / 贈品選擇，同一列 -->
                  <template v-if="r.conditionType === 'amount'">
                    <label>優惠內容<select v-model="r.benefitType">
                        <option value="fixed">固定金額</option>
                        <option value="percent">百分比折</option>
                        <option value="gift">贈送商品／贈品</option>
                      </select></label>
                    <label>滿額（元）<input type="number" min="0" v-model.number="r.minSubtotal" /></label>
                    <label>贈品選擇<select v-model="r.giftKind">
                        <option value="cake">甜點</option>
                        <option value="other">其他贈品</option>
                      </select></label>
                  </template>
                  <!-- 尺寸與盒數：優惠內容獨占首列，下一列才是購買條件與贈品選擇 -->
                  <template v-else>
                    <div class="span-all gift-benefit-repeat-row"><label>優惠內容<select v-model="r.benefitType">
                          <option value="percent">百分比折</option>
                          <option value="gift">贈送商品／贈品</option>
                        </select></label><label class="repeat-gift-check"><input type="checkbox"
                          v-model="r.repeatGift" /><span>符合倍數時，重複贈送</span></label></div>
                    <label>購買尺寸<select v-model="giftCondition(r).sizeId">
                        <option v-for="sz in store.sizes" :key="sz.id" :value="sz.id">{{ sz.name }}</option>
                      </select></label>
                    <label>每滿幾顆<input type="number" min="1" v-model.number="giftCondition(r).min" /></label>
                    <label>贈品選擇<select v-model="r.giftKind">
                        <option value="cake">甜點</option>
                        <option value="other">其他贈品</option>
                      </select></label>
                  </template>
                  <template v-if="r.giftKind === 'cake'">
                    <label>贈品尺寸<select v-model="r.giftSize">
                        <option value="">選擇尺寸</option>
                        <option v-for="sz in store.sizes" :key="sz.id" :value="sz.id">{{ sz.name }}</option>
                      </select></label>
                    <div class="gift-flavor-field">
                      <div class="gift-flavor-heading"><span class="gift-flavor-label">贈品品項</span><button type="button"
                          class="admin-light-btn gift-flavor-select-button" @click="openGiftPicker(r)">選擇品項</button>
                      </div>
                      <div class="gift-flavor-value gift-flavor-text"
                        :class="{ 'is-empty': !(r.giftFlavors || []).length }">
                        {{ (r.giftFlavors || []).join(' / ') || '目前無選擇' }}</div>
                    </div>
                  </template>
                  <label v-else>贈品說明<input v-model="r.giftName" placeholder="例如吊飾" /></label>
                  <label>贈品數量<input type="number" min="1" v-model.number="r.giftQuantity" /></label>
                  <template v-if="r.conditionType === 'quantity'">
                    <label class="gift-limit-field">贈送上限（顆）<input type="number" min="1" v-model.number="r.giftLimit"
                        placeholder="不設上限" /></label>
                  </template>
                </template>
                <div class="stack-policy-field">
                  <div class="stack-policy-header"><span>優惠併用設定</span><button v-if="r.stackMode === 'custom'"
                      type="button" class="admin-light-btn" @click="openStackPicker(r)">查看併用優惠</button></div>
                  <select v-model="r.stackMode" @change="r.stackMode === 'custom' && openStackPicker(r)">
                    <option value="all">可與其他所有優惠併用</option>
                    <option value="custom">指定可併用的優惠活動</option>
                    <option value="none">不可與其他優惠併用</option>
                  </select>
                  <p v-if="r.stackMode === 'custom'" class="stack-policy-summary">{{ stackCategorySummary(r) }}</p>
                </div>
                <label>活動開始時間<input type="datetime-local" v-model="r.startAt" /></label>
                <label>活動結束時間<input type="datetime-local" v-model="r.endAt" /></label>
                <p v-if="['special', 'combo'].includes(r.conditionType)" class="span-all promo-price-eligibility-note">
                  已享特價的商品不計入滿額折扣及滿額贈送的活動。</p>
                <label class="span-all">備註說明
                  <textarea v-model="r.label" rows="2" placeholder="選填，留空前台不顯示"></textarea>
                </label>
              </div>
            </div>
            <div class="drop-end" :class="{ 'drag-over': isDrop('promos', store.promoRules.length) }"
              @dragover.prevent="hoverRow('promos', store.promoRules.length)"
              @drop.prevent="dropRow('promos', store.promoRules.length)">拖曳優惠到最後</div>
          </div>
        </section>
      </template>
      <!-- 表單選擇器 -->
      <template v-if="page === 'builder'">
        <section class="admin-panel table-builder">
          <p>此頁面建議使用電腦網頁修改</p>
          <div class="builder-step-tabs">
            <div v-for="(s, i) in store.steps" :key="s.id" class="step-tab sortable-row"
              :class="{ 'step-drop-before': isDrop('steps', i), 'step-drop-after': isDrop('steps', i + 1) }"
              @dragover.prevent="hoverStep($event, i)" @drop.prevent="dropStep($event, i)"><span draggable="true"
                class="step-tab-handle" @dragstart="startDrag($event, 'steps', i)" @dragend="stopDrag">⠿</span><button
                :class="{ 'selected': builderStep === s.id }" @click="builderStep = s.id">STEP
                {{ String(i + 1).padStart(2, '0') }} {{ s.title }}</button><button v-if="s.id > 4" class="icon-only"
                title="刪除此步驟" @click="removeStep(s.id)"><i class="fa fa-trash-o" aria-hidden="true"></i></button></div>
            <div class="drop-end compact step-end-zone" @dragover.prevent="hoverRow('steps', store.steps.length)"
              @drop.prevent="dropRow('steps', store.steps.length)"></div>
          </div>
          <div class="step-settings"><label>步驟名稱<input v-model="currentStep.title" /></label><label>英文副標題<input
                v-model="currentStep.englishSubtitle" placeholder="例如 STEP / CAKES" /></label><label>步驟標題<input
                v-model="currentStep.heading" /></label><label>說明文字<input v-model="currentStep.description" /></label>
          </div>
          <template v-if="builderStep === 1">
            <div class="builder-linked"><strong>蛋糕商品選擇器</strong>
              <p>前台三欄商品卡片會讀取「商品管理」的口味、排序、價格和圖片。</p><button class="admin-light-btn" @click="page = 'products'">前往商品管理
                →</button>
            </div>
          </template>
          <template v-if="builderStep === 2 || builderStep === 3 || builderStep > 4">
            <FormFieldEditor :fields="builderStep === 2 ? store.addonGroups : currentFields"
              :mode="builderStep === 2 ? 'addons' : 'fields'" :global-fields="store.fields" :shared-dates="store.dates"
              :step-id="builderStep" @image="openImage" />
          </template>
          <template v-if="builderStep === 4">
            <div class="builder-linked">
              <strong>確認訂單／後續說明</strong>
              <p>商品、加購、運費、折扣及訂購人資料會自動彙總。付款方式請到左側「付款方式」管理；此處保留訂單後續確認的文案設定。</p>
            </div>
            <section class="checkout-editor checkout-editor-copy">
              <h2>訂單後續如何確認？</h2>
              <p class="checkout-editor-help">這裡控制 STEP 04 金額摘要下方的說明區塊。</p>
              <label>區塊標題<input v-model="store.followupTitle" placeholder="例如：訂單後續如何確認？" /></label>
              <label>備註內容<textarea v-model="store.followupText" rows="3" placeholder="顯示在前台說明區塊的內容"></textarea></label>
            </section>
          </template>
        </section>
      </template>
      <!-- 雲端同步狀態 -->
      <!-- <section class="admin-cloud-sync" aria-live="polite">
        <div>
          <strong>
            {{ cloudSettingsStatus.state === 'saving'
              ? '正在儲存設定'
              : cloudSettingsStatus.state === 'error'
                ? '設定同步失敗'
                : cloudSettingsStatus.state === 'ready'
                  ? '雲端設定已同步'
                  : '雲端設定狀態'
            }}
          </strong>
          <p>{{ cloudSettingsStatus.message }}</p>
        </div>
      </section> -->
      <div class="save-and-status">
        <section class="admin-sync-status" aria-live="polite">
          <i v-if="['saving', 'loading'].includes(cloudSettingsStatus.state)" class="fa fa-refresh fa-spin"
            aria-hidden="true"></i>

          <i v-else-if="cloudSettingsStatus.state === 'error'" class="fa fa-exclamation-circle" aria-hidden="true"></i>

          <i v-else-if="cloudSettingsStatus.state === 'ready'" class="fa fa-check-circle" aria-hidden="true"></i>

          <span>{{ cloudSettingsStatus.message }}</span>
        </section>
        <div class="admin-bottom-actions">
          <!-- <button class="admin-light-btn" @click="resetAll">重設全部示範資料</button> -->
          <button class="save-btn" :disabled="cloudSettingsStatus.state === 'saving'" @click="save">{{
            cloudSettingsStatus.state
              ===
              'saving' ? '儲存中…' : '儲存修改' }}</button>
        </div>
      </div>
    </main>
    <div v-if="sizeModal" class="image-modal-backdrop" @click.self="sizeModal = false">
      <div class="image-modal size-modal" role="dialog" aria-modal="true" aria-label="尺寸管理">
        <div class="admin-panel-head">
          <h2>尺寸管理</h2><button class="close-btn" @click="sizeModal = false">×</button>
        </div>
        <p>商品、運費與優惠規則共用這份尺寸清單。</p>
        <div v-for="(sz, i) in store.sizes" :key="sz.id" class="size-modal-row size-drop-row"
          :class="{ 'is-hidden': sz.enabled === false, 'size-drop-before': sizeDragTarget === i && sizeDragFrom !== i }"
          @dragover.prevent="hoverSizeDrag(i)" @drop.prevent="dropSize(i)">
          <span class="form-option-handle" draggable="true" @dragstart="startSizeDrag($event, i)"
            @dragend="clearSizeDrag">⠿</span>
          <input v-model="sz.name" placeholder="尺寸名稱（如 6 吋）" />

          <div class="item-menu-wrap"><button class="more-btn" @click="toggleMenu('size-' + sz.id)">···</button>
            <div v-if="openMenu === 'size-' + sz.id" class="admin-popmenu"><button
                @click="sz.enabled = !sz.enabled; openMenu = ''">{{ sz.enabled ? '停用' : '啟用' }}</button><button
                class="danger" @click="deleteSize(sz)">刪除尺寸</button></div>
          </div>
        </div>
        <div class="size-drop-end" :class="{ 'size-drop-before': sizeDragTarget === store.sizes.length }"
          @dragover.prevent="hoverSizeDrag(store.sizes.length)" @drop.prevent="dropSize(store.sizes.length)"></div>
        <button class="admin-dashed-btn" @click="addSize">＋ 新增尺寸</button>
        <button class="add-btn" @click="saveSizes">儲存修改</button>
      </div>
    </div>
    <div v-if="saveNotice" class="image-modal-backdrop" @click.self="saveNotice = null">
      <div class="save-notice-dialog" role="dialog" aria-modal="true" aria-labelledby="save-notice-title">
        <div class="save-notice-symbol" :class="{ error: !saveNotice.success }">{{ saveNotice.success ? '✓' : '!' }}
        </div>
        <h2 id="save-notice-title">{{ saveNotice.success ? '修改完成' : '儲存失敗' }}</h2>
        <p>{{ saveNotice.message }}</p>
        <button type="button" class="add-btn" @click="saveNotice = null">確定</button>
      </div>
    </div>

    <!-- 編輯圖片視窗：與裁切視窗分離，避免重疊與被其他容器裁掉 -->
    <div v-if="imageTarget && !showImageCropper" class="image-modal-backdrop" @click.self="closeImageEditor">
      <div class="image-modal" role="dialog" aria-modal="true" aria-label="編輯圖片">
        <div class="admin-panel-head">
          <h2>編輯圖片</h2>
          <button class="more-btn" type="button" @click="closeImageEditor">✕</button>
        </div>
        <img :src="resolveAssetImage(imageTarget.image)" alt="目前圖片" />
        <input ref="uploadInput" type="file" accept="image/*" class="file-upload-hidden" @change="receiveImage" />
        <button class="add-btn" type="button" @click="uploadInput?.click()">上傳新圖片</button>
        <button class="delete-text-btn remove-pic-btn" type="button"
          @click="imageTarget.image = assetImage('img.png'); closeImageEditor()">
          移除圖片／恢復預設圖
        </button>
        <p>圖片上限 1MB（裁切完成後）。</p>
      </div>
    </div>

    <!-- 裁切器獨立顯示在頁面最上層，不再嵌在編輯圖片 Modal 內 -->
    <Teleport to="body">
      <div v-if="showImageCropper" class="tc-crop-overlay" role="presentation">
        <div class="tc-crop-dialog" role="dialog" aria-modal="true" aria-label="裁切商品圖片">
          <div class="tc-crop-title">
            <h3>裁切商品圖片</h3>
            <button type="button" aria-label="關閉裁切" @click="closeCropper">✕</button>
          </div>
          <!-- 修改下面的 :aspect-ratio 即可設定裁切比例，例如 1、4/3、16/9、NaN（自由） -->
          <ImageCropper :image-url="cropImageUrl" :aspect-ratio="4 / 3" @confirm="handleCropConfirm"
            @cancel="closeCropper" />
        </div>
      </div>
    </Teleport>

    <div v-if="manualOpen" class="selection-modal-overlay">
      <div class="selection-modal manual-order-modal" role="dialog" aria-modal="true" aria-label="手動新增訂單">
        <h3>{{ manualEditingId ? '編輯訂單' : '手動新增訂單' }}</h3>
        <p>適用 LINE、朋友或其他非網站訂單，建立後會一起計入每週製作統計。</p>
        <h4>訂購資料</h4>
        <div class="manual-order-grid">
          <label>客人姓名<input v-model="manual.name" placeholder="姓名" /></label>
          <label>電話（選填）<input v-model="manual.phone" /></label>
          <label>LINE 名稱（選填）<input v-model="manual.line" /></label>
          <label>希望到貨／取貨日期<input type="date" v-model="manual.date" /></label>
          <label>取貨方式<select v-model="manual.shipping">
              <option value="pickup">面交／自取</option>
              <option value="delivery">黑貓冷藏宅配</option>
            </select></label>
          <label v-if="manual.shipping === 'delivery'">宅配地址<input v-model="manual.address" /></label>
          <label>訂單狀態<select v-model="manual.orderStatus">
              <option v-for="st in orderStatuses" :key="st.value" :value="st.value">{{ st.label }}</option>
            </select></label>
          <label>付款狀態<select v-model="manual.paymentStatus">
              <option v-for="st in paymentStatuses" :key="st.value" :value="st.value">{{ st.label }}</option>
            </select></label>
        </div>
        <h4>訂購甜點</h4>
        <div class="manual-cake-list" :style="{ '--size-count': manualSizes.length }">
          <div class="manual-cake-heading"><strong>口味</strong><strong v-for="sz in manualSizes" :key="sz.id">{{ sz.name
              }}</strong></div>
          <div v-for="p in manualFlavors" :key="p.id" class="manual-cake-row">
            <span>{{ p.name }}</span>
            <div v-for="sz in manualSizes" :key="sz.id" class="manual-size-cell">
              <template v-if="p.variants.find(v => v.sizeId === sz.id)">
                <!-- <small>NT$ {{money(p.variants.find(v => v.sizeId === sz.id).price)}}</small> -->
                <input type="number" min="0" step="1" :aria-label="p.name + ' ' + sz.name + '顆數'"
                  v-model.number="manual.quantities[p.variants.find(v => v.sizeId === sz.id).id]" />
              </template><span v-else class="unavailable-field">—</span>
            </div>
          </div>
        </div>
        <h4>加購選項</h4>
        <div v-for="group in manualAddonGroups" :key="group.id" class="manual-addon-field">
          <label>{{ group.title }}</label>
          <input v-if="group.type === 'text'" v-model="manual.addonAnswers[group.id]" :placeholder="group.title" />
          <textarea v-else-if="group.type === 'textarea'" v-model="manual.addonAnswers[group.id]" rows="2" />
          <input v-else-if="group.type === 'date'" type="date" v-model="manual.addonAnswers[group.id]" />
          <div v-else-if="group.type === 'checkbox'" class="manual-check-options">
            <label v-for="opt in manualAddonOptions(group)" :key="opt.id"><input type="checkbox"
                :checked="(manual.addonAnswers[group.id] || []).includes(opt.id)"
                @change="toggleManualAddon(group.id, opt.id, $event.target.checked)" />{{ opt.name }} <small
                v-if="opt.price !== '' && opt.price != null">＋NT$ {{ money(opt.price) }}</small></label>
          </div>
          <select v-else v-model="manual.addonAnswers[group.id]">
            <option value="">請選擇</option>
            <option v-for="opt in manualAddonOptions(group)" :key="opt.id" :value="opt.id">
              {{ opt.name }}{{ opt.price !== '' && opt.price != null ? '（＋NT$ ' + money(opt.price) + '）' : '' }}
            </option>
          </select>
        </div>
        <h4>贈送甜點（選填，免費且計入製作統計）</h4>
        <div v-for="(gift, index) in manual.giftItems" :key="index" class="manual-gift-row">
          <select v-model="gift.sizeId">
            <option v-for="sz in manualSizes" :key="sz.id" :value="sz.id">{{ sz.name }}</option>
          </select>
          <select v-model="gift.name">
            <option value="">請選口味</option>
            <option v-for="p in manualFlavors" :key="p.id" :value="p.name">{{ p.name }}</option>
          </select>
          <input type="number" min="1" step="1" v-model.number="gift.quantity" aria-label="贈品顆數" />
          <button type="button" class="admin-light-btn" title="刪除贈品" @click="manual.giftItems.splice(index, 1)"><i
              class="fa fa-trash-o"></i></button>
        </div>
        <button type="button" class="admin-light-btn add-btn"
          @click="manual.giftItems.push({ sizeId: manualSizes[0]?.id || '', name: '', quantity: 1 })">＋ 新增贈品</button>
        <label>運費（元）<input type="number" min="0" v-model.number="manual.shippingFee" /></label>
        <label>人工折抵（元）<input type="number" min="0" v-model.number="manual.discount" /></label>
        <label>備註<textarea v-model="manual.note" rows="2" /></label>
        <p class="price-total">訂單總額：NT$ {{ money(manualTotal) }}</p>
        <div class="selection-modal-actions"><button class="delete-text-btn" type="button"
            @click="manualOpen = false">取消</button><button class="add-btn" type="button" @click="saveManualOrder">{{
              manualEditingId ? '儲存訂單' : '新增訂單' }}</button></div>
      </div>
    </div>
    <div v-if="discountOrderOpen" class="selection-modal-overlay" @click.self="discountOrderOpen = false">
      <div class="selection-modal discount-order-modal" role="dialog" aria-modal="true" aria-label="優惠活動順序">
        <h3>優惠活動順序</h3>
        <p>由上往下依序計算金額折扣，只會顯示滿額金錢類的折扣。<br>
          <b>注意：贈品與特價商品不參與此排序。</b>
        </p>
        <div v-for="(id, i) in orderedDiscountIds" :key="id" class="discount-sort-row"
          :class="{ 'drag-over': discountDropIndex === i }" @dragover.prevent="discountDropIndex = i"
          @dragleave="discountDropIndex = -1" @drop.prevent="dropDiscountOrder(i)">
          <span class="discount-drag-handle" draggable="true" @dragstart="discountDragIndex = i"
            @dragend="discountDragIndex = -1; discountDropIndex = -1" title="拖曳排序">⠿</span><span
            class="discount-sort-name">{{
              store.promoRules.find(r => r.id === id)?.title || id}}</span><small>拖曳排序</small>
        </div>
        <div class="selection-modal-actions"><button type="button" class="add-btn"
            @click="saveDiscountOrder">完成排序</button>
        </div>
      </div>
    </div>
    <div v-if="stackPickerRule" class="selection-modal-overlay" @click.self="stackPickerRule = null">
      <div class="selection-modal" role="dialog" aria-modal="true" aria-label="選擇可併用優惠活動">
        <h3>選擇可併用的優惠活動</h3>
        <p>選擇允許與這檔優惠併用的活動，可複選。</p>
        <label v-for="activity in stackPickerActivities" :key="activity.id"
          class="gift-flavor-choice gift-flavor-option">
          <input type="checkbox" :checked="pickedStackRuleIds.includes(activity.id)"
            @change="toggleStackRule(activity.id, $event.target.checked)" /><span>{{ activity.title || '未命名活動' }}</span>
        </label>
        <div class="selection-modal-actions"><button type="button" class="admin-light-btn"
            @click="stackPickerRule = null">取消</button><button type="button" class="add-btn"
            @click="confirmStackPicker">確定</button></div>
      </div>
    </div>
    <div v-if="giftPickerRule" class="selection-modal-overlay" @click.self="giftPickerRule = null">
      <div class="selection-modal" role="dialog" aria-modal="true" aria-label="選擇贈品品項">
        <h3>選擇可贈送的口味</h3>
        <p>勾選後，前台只會提供這些口味供客人選擇。</p>
        <label v-for="p in giftFlavorOptions" :key="p.id" class="gift-flavor-choice gift-flavor-option">
          <input type="checkbox" :checked="pickedFlavors.includes(p.name)"
            @change="toggleGiftFlavor(p.name, $event.target.checked)" />
          <span>{{ p.name }}</span>
        </label>
        <div class="selection-modal-actions"><button type="button" class="admin-light-btn"
            @click="giftPickerRule = null">取消</button><button type="button" class="admin-light-btn"
            @click="confirmGiftPicker">確定</button></div>
      </div>
    </div>
  </div>
</template>

<script setup>
const emit = defineEmits(['logout'])
import logo from '../assets/images/logo-w.png'
import { resolveAssetImage, assetImage } from '../data/assetPaths.js'
// 後台展示版：全部介面以 Vue 3 Composition API + JavaScript 製作。
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { getAddonOptions } from '../data/addonOptions'
import { isPaymentMethodAvailable, paymentMethodType } from '../data/paymentMethods.js'
import { store, saveStore, resetDemo, nextOrderId, orderStatuses, paymentStatuses } from '../data/demoStore'
import { cloudSettingsStatus, saveAdminSettings, loadAdminSettings } from '../lib/firebaseAdminSettings.js'
import { loadCloudOrders, saveCloudOrder, removeCloudOrder } from '../lib/firebaseOrders.js'
import AddonEditor from './AddonEditor.vue'
import FormFieldEditor from './FormFieldEditor.vue'
import ImageCropper from './ImageCropper.vue'



const menu = [
  { id: 'overview', label: '總覽儀表板', icon: 'fa-dashboard' },
  { id: 'orders', label: '訂單管理', icon: 'fa-shopping-basket' },
  { id: 'production', label: '每週製作統計', icon: 'fa-calendar' },
  { id: 'products', label: '商品管理', icon: 'fa-cube' },
  // { id: 'options', label: '加購選項', icon: 'fa-plus' },
  { id: 'shipping', label: '運費設定', icon: 'fa-truck' },
  { id: 'payments', label: '付款方式', icon: 'fa-credit-card' },
  { id: 'promos', label: '優惠活動', icon: 'fa-percent' },
  { id: 'builder', label: '表單編輯器', icon: 'fa-list' }
]

// 是否顯示裁切視窗
const showImageCropper = ref(false)

// 裁切圖片的暫存網址
const cropImageUrl = ref('')


// 確認裁切

function handleCropConfirm(blob) {
  if (!imageTarget.value) return

  // 裁切後圖片不可超過 1MB
  if (blob.size > 1000 * 1024) {
    banner.value = '裁切後的圖片超過 1MB，請調整或壓縮圖片。'
    return
  }

  const target = imageTarget.value
  const reader = new FileReader()

  reader.onload = () => {
    target.image = String(reader.result)

    banner.value = '圖片裁切完成，請按「儲存修改」保存。'

    closeImageEditor()
  }

  reader.onerror = () => {
    banner.value = '圖片讀取失敗，請重新上傳。'
  }

  reader.readAsDataURL(blob)
}


// 關閉裁切視窗
function closeCropper() {
  showImageCropper.value = false

  if (cropImageUrl.value) {
    URL.revokeObjectURL(cropImageUrl.value)
    cropImageUrl.value = ''
  }
}

function closeImageEditor() {
  closeCropper()
  imageTarget.value = null
}
const orderDetailsRef = ref(null)

// 點擊總覽或訂單列表時，選取訂單並捲動到下方詳情。
async function openOrderDetails(order) {
  page.value = 'orders'
  selectedId.value = order.id
  await scrollToOrderDetails()
}

async function scrollToOrderDetails() {
  await nextTick()

  orderDetailsRef.value?.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  })
}

// 元件卸載時釋放暫存網址
onUnmounted(() => {
  if (cropImageUrl.value) {
    URL.revokeObjectURL(cropImageUrl.value)
  }
})
const validAdminPages = ['overview', 'orders', 'production', 'products', 'options', 'shipping', 'payments', 'promos', 'builder']
// 同一個分頁重新整理時回到上次瀏覽的後台選單
const getSavedAdminPage = () => {
  try {
    const saved = sessionStorage.getItem('touchi-admin-active-page')
    return validAdminPages.includes(saved) ? saved : 'overview'
  } catch { return 'overview' }
}
const page = ref(getSavedAdminPage())
const MenuOpen = ref(false)
function toggleRwdMenu() { MenuOpen.value = !MenuOpen.value }
function closeMenu() { MenuOpen.value = false }
function selectPage(id) { page.value = id; selectedId.value = ''; closeMenu() }
// 開啟時鎖定背景捲動；離開後台元件時還原。
watch(MenuOpen, (open) => {
  document.body.classList.toggle('touchi-admin-menu-open', open)
})
onUnmounted(() => document.body.classList.remove('touchi-admin-menu-open'))
// 換頁後清除上一頁的提示，不讓提示殘留在其他功能頁
watch(page, (newPage, oldPage) => {
  if (newPage === oldPage) return
  banner.value = ''
  MenuOpen.value = false
  try { sessionStorage.setItem('touchi-admin-active-page', newPage) } catch { /* 禁用瀏覽器儲存時不阻擋操作 */ }
})
const selectedCategory = ref('basque')
const fieldDrag = ref(null)
const fieldInsert = ref(null)
const dateInputs = ref({})
const banner = ref('')
const saveNotice = ref(null)
const cloudOrderMessage = ref('訂單尚未載入')
const cloudOrdersReady = ref(false)
const search = ref('')
const orderFilter = ref('all')
const paymentFilter = ref('all')
const selectedId = ref('')
const dateMenu = ref(-1)
const dragType = ref('')
const dragField = ref(-1)
const newDate = ref('')
const builderStep = ref(1)
function addPaymentMethod() {
  const id = uid()
  store.paymentMethods.push({ id, title: '新付款方式', type: 'manual', provider: 'manual', note: '', enabled: false })
  collapsedCards.value.payments[id] = false
  banner.value = '已新增停用中的付款方式，完成設定後再啟用'
  jumpToNew(`[data-payment-id="${id}"]`)
}
/** 付款 QR Code 是公開圖片；只接受安全的點陣圖片格式，不儲存暫時性的 blob URL。 */
function uploadPaymentImage(event, method) {
  const input = event.target
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    banner.value = '付款圖片僅支援 PNG、JPG 或 WebP 格式'
    return
  }
  // 圖片隨付款方式設定儲存，限制大小避免超過 5 MB 快照上限。
  if (file.size > 600 * 1024) {
    banner.value = '付款圖片不可超過 600 KB，請先將 QR Code 圖片縮小或壓縮後上傳'
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result !== 'string' || !reader.result.startsWith(`data:${file.type};base64,`)) {
      banner.value = '付款圖片讀取失敗，請重新選擇圖片'
      return
    }
    method.paymentImage = reader.result
    banner.value = '付款圖片已加入，請按「儲存修改」同步到 Firebase'
  }
  reader.onerror = () => { banner.value = '付款圖片讀取失敗，請重新上傳' }
  reader.readAsDataURL(file)
}
function removePaymentMethod(index) {
  if (!confirm('確定刪除這個付款方式？')) return
  store.paymentMethods.splice(index, 1)
}
function paymentMethodStatus(method) {
  if (paymentMethodType(method) === 'online' && !isPaymentMethodAvailable(method)) return '未串接'
  return method.enabled ? '啟用中' : '已停用'
}
function onPaymentTypeChange(method) {
  if (method.type === 'online') {
    if (!['jkopay', 'linepay'].includes(method.provider)) method.provider = 'jkopay'
    method.enabled = false
  } else method.provider = 'manual'
}
function togglePaymentEnabled(method) {
  if (!method.enabled && !isPaymentMethodAvailable(method)) {
    method.enabled = false
    banner.value = '線上金流尚未完成 API 串接，無法開放前台付款'
    return
  }
  method.enabled = !method.enabled
}

const addonKinds = [{ id: 'image-radio', label: '單選題－有圖片' }, { id: 'radio', label: '單選題－不用圖片' }, { id: 'select-quantity', label: '下拉選單－數量計價' }, { id: 'select', label: '下拉選單' }]
const openMenu = ref('')
const sizeModal = ref(false)
const sizeDragFrom = ref(null)
const sizeDragTarget = ref(null)
const collapsedCards = ref({ shipping: {}, promos: {}, products: {}, payments: {} })
const cardExpanded = (section, id) => collapsedCards.value[section]?.[id] !== true
function toggleCard(section, id) { collapsedCards.value[section][id] = !collapsedCards.value[section][id] }
const productExpanded = id => cardExpanded('products', id)
function toggleProduct(id) { toggleCard('products', id) }
function jumpToNew(selector) { nextTick(() => { const element = document.querySelector(selector); if (!element) return; element.scrollIntoView({ behavior: 'smooth', block: 'center' }); const input = element.querySelector('input.inline-title, input'); input?.focus({ preventScroll: true }) }) }
const clock = ref(Date.now())
let statusTimer
onMounted(() => { reloadCloudOrders(); if (!store.categories.some(c => c.id === selectedCategory.value)) selectedCategory.value = store.categories[0]?.id || 'basque'; statusTimer = setInterval(() => { clock.value = Date.now() }, 30000) })
onUnmounted(() => clearInterval(statusTimer))
const imageTarget = ref(null)
const uploadInput = ref(null)
const dragInfo = ref(null)
const overInfo = ref(null)
const activeCategory = computed(() => store.categories.find(c => c.id === selectedCategory.value) || store.categories[0])
const categoryProducts = computed(() => store.products.filter(p => (p.categoryId || 'basque') === activeCategory.value?.id))
const currentFields = computed(() => store.fields.filter(f => f.step === builderStep.value))
const currentStep = computed(() => store.steps.find(s => s.id === builderStep.value) || store.steps[0])


function toggleMenu(id) { openMenu.value = openMenu.value === id ? '' : id }
function addCategory() { const category = { id: uid(), name: '新商品分類', hideTitle: false, visible: true }; store.categories.push(category); selectedCategory.value = category.id }
function deleteCategory() { if (!activeCategory.value) return; if (categoryProducts.value.length) { banner.value = '此分類仍有商品，請先移動或刪除商品。'; return } if (store.categories.length === 1) { banner.value = '至少需保留一個商品分類'; return } if (confirm('確定刪除商品分類？')) { store.categories.splice(store.categories.indexOf(activeCategory.value), 1); selectedCategory.value = store.categories[0].id; openMenu.value = '' } }
function sizeIdFromValue(value) { return store.sizes.find(s => s.value != null && value != null && String(s.value) === String(value))?.id || '' }
function addVariant(product) {
  const unused = store.sizes.find(sz => sz.enabled !== false && !product.variants.some(v => (v.sizeId || sizeIdFromValue(v.size)) === sz.id))
  if (!unused) { banner.value = '沒有其他可選尺寸，請先開啟尺寸管理新增尺寸'; return }
  product.variants.push({ id: uid(), sizeId: unused.id, size: unused.value, price: '', enabled: true })
}
function changeVariantSize(product, variant, id) {
  if (product.variants.some(v => v !== variant && (v.sizeId || sizeIdFromValue(v.size)) === id)) { banner.value = '同一口味不能重複尺寸'; return }
  variant.sizeId = id; variant.size = store.sizes.find(s => s.id === id)?.value || variant.size
}
// 提醒啟用且準備上架的商品：空白售價不等於 0 元（0 元是合法免費售價）。
function productPriceWarnings(product) {
  if (product.visible === false) return []
  const variants = (product.variants || []).filter(v => v.enabled !== false)
  if (!variants.length) return ['沒有啟用的販售尺寸']
  const missing = variants.filter(v => v.price === '' || v.price == null ||
    !Number.isFinite(Number(v.price)) || Number(v.price) < 0)
  return missing.map(v => {
    const sizeId = v.sizeId || sizeIdFromValue(v.size)
    const size = store.sizes.find(sz => sz.id === sizeId)?.name || v.size || '未指定尺寸'
    return `${size} 尚未設定售價`
  })
}
// 時間
function formatOrderDate(value) {
  if (!value) return '—'

  const date = new Date(value.replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).format(date)
}
function addProduct() { const sz = store.sizes.find(s => s.enabled !== false); const id = uid(); store.products.push({ id, categoryId: activeCategory.value?.id || 'basque', name: '新口味', description: '', image: assetImage('img.png'), visible: true, variants: sz ? [{ id: uid(), sizeId: sz.id, size: sz.value, price: '', enabled: true }] : [] }); collapsedCards.value.products[id] = false; jumpToNew(`[data-product-id="${id}"]`) }
function addSize() { store.sizes.push({ id: uid(), name: '新尺寸', value: null, enabled: true }) }
function saveSizes() {
  const names = store.sizes.map(s => s.name.trim())
  if (names.some(n => !n) || new Set(names).size !== names.length) { banner.value = '尺寸名稱不可空白或重複'; return }
  save(); sizeModal.value = false
}
function deleteSize(sz) {
  const used = store.products.some(p => p.variants?.some(v => v.sizeId === sz.id || (!v.sizeId && sz.value != null && Number(v.size) === Number(sz.value)))) || store.shippingRules.some(r => r.sizeRanges?.some(c => c.sizeId === sz.id)) || store.promoRules.some(r => r.conditions?.some(c => c.sizeId === sz.id) || r.giftSize === sz.id) || store.orders.some(o => [...(o.items || []), ...(o.giftItems || [])].some(i => itemSizeId(i.size, i.sizeId) === sz.id))
  if (used) { banner.value = '此尺寸已被商品、運費、優惠或歷史訂單使用；請改用停用'; return }
  store.sizes.splice(store.sizes.indexOf(sz), 1); openMenu.value = ''
}
function startSizeDrag(e, i) {
  sizeDragFrom.value = i; sizeDragTarget.value = null;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', String(i))
}
function hoverSizeDrag(i) {
  if (sizeDragFrom.value !== null) sizeDragTarget.value = i
}
function clearSizeDrag() {
  sizeDragFrom.value = null; sizeDragTarget.value = null
}
function dropSize(i) {
  const source = sizeDragFrom.value;
  if (source === null) return;
  const destination = i > source ? i - 1 : i;
  if (destination !== source) {
    const [sz] = store.sizes.splice(source, 1);
    store.sizes.splice(destination, 0, sz)
  } clearSizeDrag()
}
function shippingRanges(r) {
  return r.sizeRanges ??= (store.sizes.map(sz => ({ sizeId: sz.id, min: 0, max: null })))
}
function addShippingRange(r) {
  const used = new Set(shippingRanges(r).map(x => x.sizeId));
  const sz = store.sizes.find(s => !used.has(s.id));
  if (!sz) {
    banner.value = '已列出全部尺寸'; return
  } r.sizeRanges.push({ sizeId: sz.id, min: 0, max: null })
}
// 題型可由「新增」按鈕或右側 ··· 選單選取。
function addAddonGroup(type) {
  store.addonGroups.push({
    id: uid(), title: '新增加購選項', type, visible: true, required: false,
    unitPrice: '15', maxQuantity: 20,
    options: type === 'select-quantity' ? [] : [{ id: uid(), name: '新選項', price: '', image: assetImage('img.png'), visible: true }]
  })
  openMenu.value = ''
}
function changeAddonType(group, type) {
  if (group.type === type) { openMenu.value = ''; return }
  group.type = type
  if (type === 'select-quantity') {
    if (group.unitPrice === undefined) group.unitPrice = '15'
    if (!group.maxQuantity) group.maxQuantity = 20
  } else if (!group.options?.length) {
    group.options = [{ id: uid(), name: '新選項', price: '', image: assetImage('img.png'), visible: true }]
  }
  openMenu.value = ''
}
function removeItem(arr, index) {
  if (confirm('確定刪除？')) arr.splice(index, 1)
}
function startDrag(event, scope, index) {
  dragInfo.value = { scope, index };
  overInfo.value = null;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', String(index))
}
function hoverRow(scope, index) {
  if (dragInfo.value?.scope === scope) overInfo.value = { scope, index }
}
function isDrop(scope, index) {
  return overInfo.value?.scope === scope && overInfo.value?.index === index
}
// 橫向 STEP 排序：插入指示線依滑鼠落在籤的左半或右半顯示。
function hoverStep(event, index) {
  if (dragInfo.value?.scope !== 'steps') return
  const rect = event.currentTarget.getBoundingClientRect()
  hoverRow('steps', event.clientX < rect.left + rect.width / 2 ? index : index + 1)
}
function dropStep(event, index) {
  if (dragInfo.value?.scope !== 'steps') return
  const rect = event.currentTarget.getBoundingClientRect()
  dropRow('steps', event.clientX < rect.left + rect.width / 2 ? index : index + 1)
}
function stopDrag() { dragInfo.value = null; overInfo.value = null }
function dropRow(scope, index, group) {
  if (dragInfo.value?.scope !== scope) { stopDrag(); return }
  const arr = scope === 'products' ? store.products : scope === 'categories' ? store.categories : scope === 'groups' ? store.addonGroups : scope === 'fields' ? store.fields : scope === 'shipping' ? store.shippingRules : scope === 'payments' ? store.paymentMethods : scope === 'promos' ? store.promoRules : scope === 'steps' ? store.steps : group?.options
  if (!arr) { stopDrag(); return }
  const from = dragInfo.value.index; const [item] = arr.splice(from, 1);
  arr.splice(from < index ? index - 1 : index, 0, item)
  stopDrag()
}
// 裁切後的圖片隨網站設定一同儲存。
function openImage(item) {
  imageTarget.value = item
}

function receiveImage(event) {
  const file = event.target.files?.[0]

  if (!file || !imageTarget.value) return

  // 開啟圖片裁切視窗
  if (cropImageUrl.value) {
    URL.revokeObjectURL(cropImageUrl.value)
  }

  cropImageUrl.value = URL.createObjectURL(file)
  showImageCropper.value = true

  event.target.value = ''
}

const types = [
  { id: 'radio', label: '單選題', icon: 'fa-dot-circle-o' },
  { id: 'image-radio', label: '單選題－有圖片', icon: 'fa-picture-o' },
  { id: 'select', label: '下拉選單', icon: 'fa-caret-down' },
  { id: 'select-quantity', label: '下拉選單－數量計價', icon: 'fa-list-ol' },
  { id: 'text', label: '單行文字', icon: 'fa-font' },
  { id: 'textarea', label: '多行文字', icon: 'fa-align-left' },
  { id: 'checkbox', label: '複選題', icon: 'fa-check-square-o' },
  { id: 'date', label: '日期', icon: 'fa-calendar' }
]
const typeIcon = type => types.find(t => t.id === type)?.icon || 'fa-font'
function addShipping() { const id = uid(); store.shippingRules.push({ id, label: '新運費', description: '', sizeRanges: store.sizes.map(sz => ({ sizeId: sz.id, min: 0, max: null })), fee: 0, visible: false }); collapsedCards.value.shipping[id] = false; banner.value = '已新增停用中的運費規則，完成設定後請從右側選單啟用'; jumpToNew(`[data-shipping-id="${id}"]`) }
const manualOpen = ref(false)
const manualEditingId = ref('')
const manualSizes = computed(() => store.sizes.filter(s => s.enabled !== false))
const manualFlavors = computed(() => store.products.filter(p => p.visible !== false).map(p => ({ ...p, variants: (p.variants || []).filter(v => v.enabled !== false && v.price !== '' && v.price != null && manualSizes.value.some(sz => sz.id === v.sizeId)) })).filter(p => p.variants.length))
const manualProducts = computed(() => manualFlavors.value.flatMap(p => p.variants.map(v => ({ id: v.id, name: p.name, size: store.sizes.find(s => s.id === v.sizeId)?.name || v.size, sizeId: v.sizeId, price: Number(v.price) }))))
const manualAddonGroups = computed(() => store.addonGroups.filter(g => g.visible !== false))
const manualAddonOptions = group => getAddonOptions(group)
const manual = ref({})
const manualAddonTotal = computed(() => manualAddonGroups.value.reduce((sum, group) => {
  const answer = manual.value.addonAnswers?.[group.id]
  const chosen = Array.isArray(answer) ? answer : [answer]
  return sum + manualAddonOptions(group).filter(opt => chosen.includes(opt.id)).reduce((n, opt) => n + Number(opt.price || 0), 0)
}, 0))
const manualTotal = computed(() => Math.max(0, manualProducts.value.reduce((n, p) => n + p.price * Math.max(0, Math.floor(Number(manual.value.quantities?.[p.id]) || 0)), 0) + manualAddonTotal.value + Number(manual.value.shippingFee || 0) - Number(manual.value.discount || 0)))
function toggleManualAddon(id, optId, checked) { const before = Array.isArray(manual.value.addonAnswers[id]) ? manual.value.addonAnswers[id] : []; manual.value.addonAnswers[id] = checked ? [...before, optId] : before.filter(x => x !== optId) }
function startManualOrder() { manualEditingId.value = ''; manual.value = { name: '', phone: '', line: '', date: '', shipping: 'pickup', address: '', orderStatus: 'confirmed', paymentStatus: 'unpaid', quantities: {}, addonAnswers: {}, giftItems: [], shippingFee: 0, discount: 0, note: '' }; manualOpen.value = true }
function startEditOrder(order) {
  startManualOrder(); manualEditingId.value = order.id
  const quantities = {}
  for (const item of order.items || []) { const product = manualProducts.value.find(p => p.id === item.id) || (manualProducts.value.find(p => p.name === item.name && p.sizeId === itemSizeId(item.size, item.sizeId))); if (product) quantities[product.id] = (quantities[product.id] || 0) + Number(item.quantity || 0) }
  manual.value = { ...manual.value, name: order.name || '', phone: order.phone || '', line: order.line || '', date: order.date || '', shipping: order.shipping || 'pickup', address: order.address || '', orderStatus: order.orderStatus || 'pending', paymentStatus: order.paymentStatus || 'unpaid', quantities, addonAnswers: { ...(order.addonAnswers || {}) }, giftItems: (order.giftItems || []).map(g => ({ ...g, sizeId: itemSizeId(g.size, g.sizeId) })), shippingFee: order.shippingFee || 0, discount: order.discount || 0, note: order.note || '' }
  // 相容 V10 舊訂單蠟燭、餐盤資料。
  if (!manual.value.addonAnswers.candle && order.candle) { const group = manualAddonGroups.value.find(g => g.id === 'candle'); manual.value.addonAnswers.candle = manualAddonOptions(group || {}).find(o => o.name === order.candle)?.id || '' }
  if (manual.value.addonAnswers.plates == null && order.plates != null) manual.value.addonAnswers.plates = String(order.plates)
}
async function saveManualOrder() {
  const m = manual.value
  if (!m.name?.trim() || !m.date) {
    const missing = [!m.name?.trim() ? '姓名' : null, !m.date ? '希望日期' : null].filter(Boolean)
    window.alert(`請填寫${missing.join('、')}`)
    return
  }
  const items = manualProducts.value.filter(p => Number(m.quantities[p.id]) > 0).map(p => ({ ...p, quantity: Math.floor(Number(m.quantities[p.id])) }))
  if (!items.length) { window.alert('請至少選擇一顆甜點'); return }
  if ((m.giftItems || []).some(g => !g.name || !Number.isInteger(Number(g.quantity)) || Number(g.quantity) < 1)) { window.alert('贈品請指定口味及正確數量'); return }
  const addons = manualAddonGroups.value.flatMap(group => {
    const answers = Array.isArray(m.addonAnswers[group.id]) ? m.addonAnswers[group.id] : [m.addonAnswers[group.id]]
    return manualAddonOptions(group).filter(o => answers.includes(o.id)).map(o => ({ groupId: group.id, group: group.title, name: o.name, price: Number(o.price || 0) }))
  })
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0) + manualAddonTotal.value
  const existing = store.orders.find(o => o.id === manualEditingId.value)
  const order = { ...(existing || {}), id: existing?.id || nextOrderId(), createdAt: existing?.createdAt || new Date().toISOString(), origin: existing?.origin || 'manual', name: m.name, phone: m.phone, line: m.line, date: m.date, shipping: m.shipping, address: m.address, note: m.note, items, addons, addonAnswers: { ...m.addonAnswers }, candle: addons.find(a => a.groupId === 'candle')?.name || '', plates: Number(m.addonAnswers.plates || 0), giftItems: m.giftItems.map(g => ({ ...g, size: store.sizes.find(sz => sz.id === g.sizeId)?.name || g.size, quantity: Number(g.quantity) })), subtotal, shippingFee: Number(m.shippingFee || 0), discount: Number(m.discount || 0), total: manualTotal.value, orderStatus: m.orderStatus, paymentStatus: m.paymentStatus }
  if (existing) { store.orders.splice(store.orders.indexOf(existing), 1, order) } else store.orders.unshift(order)
  const saved = await save()
  if (saved) { selectedId.value = order.id; manualOpen.value = false; manualEditingId.value = '' }
}
async function deleteOrder(order) {
  if (!cloudOrdersReady.value) { banner.value = '雲端訂單尚未載入，無法刪除'; return }
  if (!confirm(`確定刪除訂單 ${order.id}？刪除後無法復原。`)) return
  try {
    await removeCloudOrder(order)
    store.orders.splice(store.orders.indexOf(order), 1)
    selectedId.value = ''
    saveStore()
    banner.value = '雲端訂單已刪除'
  } catch (error) { banner.value = `刪除失敗：${error.message}` }
}
const availableSkuOptions = computed(() => store.products.flatMap(p => (p.variants || []).filter(v => v.enabled !== false && v.price !== '' && v.price != null).map(v => ({ id: v.id, label: `${p.name}／${store.sizes.find(sz => sz.id === v.sizeId)?.name || v.size}`, price: Number(v.price) }))))
const skuPrice = id => availableSkuOptions.value.find(x => x.id === id)?.price ?? '—'
const comboSkuGroups = computed(() => store.sizes.map(size => ({
  id: size.id, name: size.name, items: store.products.filter(p => p.visible !== false).flatMap(p => (p.variants || [])
    .filter(v => v.sizeId === size.id && v.enabled !== false && v.price !== '' && v.price != null)
    .map(v => ({ id: v.id, name: p.name })))
})).filter(group => group.items.length).sort((a, b) => {
  const num = name => parseFloat(name)
  return (Number.isFinite(num(a.name)) ? num(a.name) : 9999) - (Number.isFinite(num(b.name)) ? num(b.name) : 9999)
}))
function toggleComboSku(rule, key, id, checked) { const old = rule[key] || []; rule[key] = checked ? [...new Set([...old, id])] : old.filter(x => x !== id) }
const stackPickerRule = ref(null)
const pickedStackRuleIds = ref([])
// 指定併用只能選擇另一檔願意併用的活動；拒絕併用者不可被加入清單。
const stackPickerActivities = computed(() => store.promoRules.filter(r =>
  r.id !== stackPickerRule.value?.id && r.enabled !== false && (r.stackMode || 'none') !== 'none'
))
function openStackPicker(rule) {
  stackPickerRule.value = rule
  const allowedIds = new Set(stackPickerActivities.value.map(activity => activity.id))
  pickedStackRuleIds.value = (rule.stackRuleIds || []).filter(id => allowedIds.has(id))
}
function toggleStackRule(id, checked) {
  pickedStackRuleIds.value = checked ? [...new Set([...pickedStackRuleIds.value, id])] : pickedStackRuleIds.value.filter(x => x !== id)
}
function confirmStackPicker() {
  // 儲存時再檢查一次，避免視窗打開後其他活動已經被設成不可併用。
  const allowedIds = new Set(stackPickerActivities.value.map(activity => activity.id))
  if (stackPickerRule.value) stackPickerRule.value.stackRuleIds = pickedStackRuleIds.value.filter(id => allowedIds.has(id))
  stackPickerRule.value = null
}
function stackCategorySummary(rule) {
  return (rule.stackRuleIds || []).map(id => store.promoRules.find(r => r.id === id)?.title).filter(Boolean).join('／') || '目前無選擇'
}
const discountOrderOpen = ref(false)
const discountDragIndex = ref(-1)
const discountDropIndex = ref(-1)
const eligibleDiscountRules = computed(() => store.promoRules.filter(r => !['special', 'combo'].includes(r.conditionType) && r.benefitType !== 'gift' && r.stackMode !== 'none'))
const orderedDiscountIds = computed(() => {
  const ids = eligibleDiscountRules.value.map(r => r.id)
  const saved = (store.discountOrder || []).filter(id => ids.includes(id))
  return [...saved, ...ids.filter(id => !saved.includes(id))]
})
function dropDiscountOrder(target) { const list = [...orderedDiscountIds.value], source = discountDragIndex.value; if (source < 0 || source >= list.length) return; const [id] = list.splice(source, 1); list.splice(target, 0, id); store.discountOrder = list; discountDragIndex.value = -1; discountDropIndex.value = -1 }
async function saveDiscountOrder() { const saved = await save(); if (saved) { discountOrderOpen.value = false; banner.value = '優惠活動順序已儲存至 Firebase' } }
const giftPickerRule = ref(null)
const pickedFlavors = ref([])
// 贈品口味是活動可提供的選項，不以商品售價／尺寸規格限制（未上架的口味也可用於贈品）。
const giftFlavorOptions = computed(() => store.products.filter(p => p.name?.trim()).filter((p, index, items) => items.findIndex(item => item.name.trim() === p.name.trim()) === index))
function openGiftPicker(rule) { giftPickerRule.value = rule; pickedFlavors.value = [...(rule.giftFlavors || [])] }
function toggleGiftFlavor(name, checked) { pickedFlavors.value = checked ? [...new Set([...pickedFlavors.value, name])] : pickedFlavors.value.filter(x => x !== name) }
function confirmGiftPicker() {
  if (giftPickerRule.value) giftPickerRule.value.giftFlavors = [...pickedFlavors.value]
  giftPickerRule.value = null
}
function giftCondition(rule) { if (!rule.conditions?.length) rule.conditions = [{ sizeId: 'size-6', min: 2 }]; return rule.conditions[0] }
function promoTiers(rule) { if (!rule.tiers?.length) rule.tiers = [{ minSubtotal: rule.minSubtotal || 0, amount: rule.amount || 0, discountRate: rule.discountRate ?? 95, sizeId: rule.conditions?.[0]?.sizeId || 'size-6', min: rule.conditions?.[0]?.min || 2 }]; return rule.tiers }
function addPromoTier(rule) { rule.tiers.push({ minSubtotal: 0, amount: 0, discountRate: 95, sizeId: store.sizes[0]?.id || 'size-6', min: 1 }) }
function onPromoConditionChange(rule) { if (['special', 'combo'].includes(rule.conditionType)) { rule.autoApply = true; rule.specialItems ||= []; rule.comboA ||= []; rule.comboB ||= []; rule.comboRepeat ??= true; rule.stackCategories ||= [] } }
function addPromo() { const id = uid(); store.promoRules.push({ id, title: '新優惠活動', code: '', conditionType: 'amount', benefitType: 'fixed', minSubtotal: 0, conditions: [], amount: 0, discountRate: 95, giftKind: 'other', giftName: '', giftSize: '', giftQuantity: 1, giftFlavors: [], repeatGift: false, giftLimit: null, tiers: [{ minSubtotal: 1000, amount: 50, discountRate: 95, sizeId: 'size-6', min: 2 }], label: '', startAt: '', endAt: '', stackMode: 'none', replaceOtherPromos: false, stackRuleIds: [], specialItems: [], comboA: [], comboB: [], comboPrice: 1399, comboRepeat: true, enabled: true, autoApply: false }); openMenu.value = ''; collapsedCards.value.promos[id] = false; jumpToNew(`[data-promo-id="${id}"]`) }
function promoState(r) { clock.value; if (r.enabled === false) return '手動停用'; const now = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 16); if (r.startAt && now < r.startAt) return '尚未開始'; if (r.endAt && now > r.endAt) return '已結束'; return '進行中' }
function addStep() { const id = Math.max(...store.steps.map(s => s.id), 4) + 1; store.steps.splice(Math.max(store.steps.length - 1, 0), 0, { id, title: '新步驟', englishSubtitle: '', heading: '請填寫資料', description: '請完成以下欄位。' }); builderStep.value = id }
function removeStep(id) { if (!confirm('確定刪除這個步驟及裡面的自訂欄位？')) return; store.steps.splice(store.steps.findIndex(s => s.id === id), 1); store.fields = store.fields.filter(f => f.step !== id); builderStep.value = 3 }
function deleteField(f) { if (f.system && !confirm('此為系統欄位，刪除可能使訂單資料不完整。確定刪除？')) return; removeItem(store.fields, store.fields.indexOf(f)) }

const uid = () => 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)
const money = (n) => Number(n || 0).toLocaleString('zh-TW')
const statusText = (value) => orderStatuses.find(s => s.value === value)?.label || value
const paymentText = (value) => paymentStatuses.find(s => s.value === value)?.label || value
const shippingText = (v) => v === 'delivery' ? '黑貓冷藏宅配' : '面交／自取'
const sizeLabel = (sizeId, oldSize) => store.sizes.find(s => s.id === sizeId)?.name || (oldSize == null ? '未指定尺寸' : /吋|方|盒|片/.test(String(oldSize)) ? String(oldSize) : `${oldSize} 吋`)
const typeText = (v) => addonKinds.find(t => t.id === v)?.label || types.find(t => t.id === v)?.label || v
const selectedOrder = computed(() => store.orders.find(o => o.id === selectedId.value))
const filteredOrders = computed(() => store.orders.filter(o => (orderFilter.value === 'all' || o.orderStatus === orderFilter.value) && (paymentFilter.value === 'all' || o.paymentStatus === paymentFilter.value) && [o.id, o.name, o.phone, o.line].join(' ').toLowerCase().includes(search.value.toLowerCase())))
const overviewStats = computed(() => [
  { label: '全部訂單', value: store.orders.length, unit: '筆' },
  { label: '待確認', value: store.orders.filter(o => o.orderStatus === 'pending').length, unit: '筆' },
  { label: '待付款', value: store.orders.filter(o => o.paymentStatus === 'unpaid').length, unit: '筆' },
  { label: '已付款', value: store.orders.filter(o => o.paymentStatus === 'paid').length, unit: '筆' }
])
function mondayOf(value) { const d = new Date(value + 'T12:00:00'); if (Number.isNaN(d.getTime())) return ''; d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
function plusDays(value, days) { const d = new Date(value + 'T12:00:00'); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const weeks = computed(() => {
  const keys = [...new Set([...store.orders.map(o => mondayOf(o.date)), ...store.dates.map(d => mondayOf(d.value))].filter(Boolean))].sort()
  return keys.map(key => ({ key, text: `${key.slice(5).replace('-', '/')} ～ ${plusDays(key, 6).slice(5).replace('-', '/')}` }))
})
const selectedWeek = ref('')
watch(weeks, (ws) => { if (!ws.find(x => x.key === selectedWeek.value)) selectedWeek.value = ws[0]?.key || '' }, { immediate: true })
const weeklyOrders = computed(() => store.orders.filter(o => mondayOf(o.date) === selectedWeek.value && !['pending', 'cancelled'].includes(o.orderStatus)))
const pickupOrders = computed(() => weeklyOrders.value.filter(o => o.shipping !== 'delivery').length)
const deliveryOrders = computed(() => weeklyOrders.value.filter(o => o.shipping === 'delivery').length)
function itemSizeId(size, sizeId) { return sizeId || store.sizes.find(sz => sz.value != null && size != null && String(sz.value) === String(size))?.id || store.sizes.find(sz => sz.name === size)?.id || '' }
const productionRows = computed(() => {
  const map = new Map()
  function append(name, sizeId, qty) {
    if (!sizeId || !qty) return
    if (!map.has(name)) map.set(name, { name, counts: {} })
    const row = map.get(name); row.counts[sizeId] = (row.counts[sizeId] || 0) + Number(qty)
  }
  weeklyOrders.value.forEach(order => {
    ; (order.items || []).forEach(item => append(item.name, itemSizeId(item.size, item.sizeId), item.quantity))
    if (order.giftItems?.length) order.giftItems.forEach(g => append(g.name, itemSizeId(g.size, g.sizeId), g.quantity))
    else if (order.giftSize && order.giftQuantity) append('贈品（待指定口味）', order.giftSize, order.giftQuantity)
  })
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'))
})
const sizeSum = sizeId => productionRows.value.reduce((total, row) => total + Number(row.counts[sizeId] || 0), 0)
async function reloadCloudOrders() {
  cloudOrderMessage.value = '正在讀取 Firebase 訂單…'
  try {
    const orders = await loadCloudOrders()
    store.orders.splice(0, store.orders.length, ...orders)
    saveStore() // 同步前台記憶體資料，訂單只由雲端載入。
    cloudOrdersReady.value = true
    cloudOrderMessage.value = `雲端訂單已載入，共 ${orders.length} 筆（本機示範訂單未上傳）`
  } catch (error) {
    cloudOrdersReady.value = false
    cloudOrderMessage.value = `訂單載入失敗：${error.message}；禁止直接操作本機示範訂單`
  }
}
async function save() {
  if (page.value !== 'orders') {
    const missingPrices = store.products.flatMap(product =>
      productPriceWarnings(product).map(warning => `${product.name || '未命名商品'}：${warning}`)
    )
    if (missingPrices.length) {
      const preview = missingPrices.slice(0, 10).map(w => `• ${w}`).join('\n')
      const rest = missingPrices.length > 10 ? `\n…另外還有 ${missingPrices.length - 10} 項` : ''
      const message = `請輸入價格！\n\n${preview}${rest}\n\n請先完成以上已上架商品的販售尺寸售價，才能儲存。`
      window.alert(message)
      banner.value = '請輸入價格：已上架商品的販售尺寸尚未完成售價設定。'
      saveNotice.value = { success: false, message: banner.value }
      return false
    }
  }
  const invalidSpecial = page.value === 'promos' ? store.promoRules.find(r => r.enabled !== false && r.conditionType === 'special' && (
    !(r.specialItems || []).length || (r.specialItems || []).some(item => !item.skuId || item.salePrice === '' || !Number.isFinite(Number(item.salePrice)) || Number(item.salePrice) <= 0 || Number(item.salePrice) >= Number(skuPrice(item.skuId)))
  )) : null
  if (invalidSpecial) { banner.value = `優惠「${invalidSpecial.title || '未命名活動'}」請至少設定一個有效特價商品，且特價須低於原價。`; saveNotice.value = { success: false, message: banner.value }; return false }
  const invalidCombo = page.value === 'promos' ? store.promoRules.find(r => r.enabled !== false && r.conditionType === 'combo' && (
    !(r.comboA || []).length || !(r.comboB || []).length || !Number.isFinite(Number(r.comboPrice)) || Number(r.comboPrice) <= 0
  )) : null
  if (invalidCombo) { banner.value = `優惠「${invalidCombo.title || '未命名活動'}」請設定 A、B 組商品及組合價。`; saveNotice.value = { success: false, message: banner.value }; return false }
  const invalid = page.value === 'promos' ? store.promoRules.find(r => r.enabled !== false && r.benefitType === 'gift' && !['special', 'combo'].includes(r.conditionType) && r.giftKind === 'cake' && (!(r.giftFlavors || []).length || !r.giftSize)) : null
  if (invalid) { banner.value = `優惠「${invalid.title || '未命名活動'}」贈送甜點必須先選擇贈品尺寸與至少一個口味，才能儲存啟用。`; saveNotice.value = { success: false, message: banner.value }; return false }
  if (page.value === 'orders') {
    if (!cloudOrdersReady.value) {
      saveNotice.value = { success: false, message: '訂單還沒成功載入 Firebase，請先確認連線' }
      return false
    }
    try {
      await Promise.all(store.orders.map(order => saveCloudOrder(order)))
      saveStore()
      saveNotice.value = { success: true, message: '訂單已儲存至 Firebase' }
      return true
    } catch (error) {
      saveNotice.value = { success: false, message: `訂單雲端儲存失敗：${error.message}` }
      return false
    }
  }
  const ok = saveStore()
  if (!ok) {
    banner.value = '本機儲存失敗：請檢查圖片大小與本機空間。'
    saveNotice.value = { success: false, message: banner.value }
    return false
  }
  try {
    await saveAdminSettings()
    banner.value = ''
    saveNotice.value = { success: true, message: '已修改完成' }
    return true
  } catch (error) {
    banner.value = `雲端儲存失敗：${error.message}`
    saveNotice.value = { success: false, message: banner.value }
    return false
  }
}
async function reloadCloud() {
  if (!confirm('重新讀取雲端設定將覆蓋本機未儲存的設定變更（不影響本機測試訂單），確定繼續？')) return
  try {
    const loaded = await loadAdminSettings()
    banner.value = loaded ? '已從 Firebase 重新載入設定' : '雲端還沒有設定，已保留目前的本機設定'
  } catch (error) { banner.value = `讀取失敗：${error.message}` }
}
function resetAll() {
  if (confirm('確定重設所有示範資料？你在本機做過的修改都會還原。')) { resetDemo(); selectedId.value = ''; banner.value = '已恢復示範資料。' }
}
function move(arr, i, delta) {
  const j = i + delta; if (j < 0 || j >= arr.length) return;[arr[i], arr[j]] = [arr[j], arr[i]]
}
function remove(arr, i) {
  if (confirm('確定刪除這筆設定？')) arr.splice(i, 1)
}
function addDate() {
  if (!newDate.value) return;
  if (store.dates.some(d => d.value === newDate.value)) {
    banner.value = '此日期已存在'; return
  } store.dates.push({
    value: newDate.value, label: newDate.value.replaceAll('-', '/'), visible: true
  });
  store.dates.sort((a, b) => a.value.localeCompare(b.value)); newDate.value = ''
}
function editDate(i) {
  dateMenu.value = -1;
  const d = store.dates[i];
  const date = prompt('修改日期（YYYY-MM-DD）', d.value);
  if (!date) return; if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    banner.value = '日期格式錯誤'; return
  } d.value = date; d.label = date.replaceAll('-', '/')
}
function addField(type, index = currentFields.value.length) {
  const obj = { id: uid(), type, title: '新題目', required: false, visible: true, system: false, step: builderStep.value, unitPrice: '15', maxQuantity: 20 }
  if (['radio', 'image-radio', 'select', 'select-options', 'checkbox'].includes(type)) obj.options = [{ label: '選項 1', price: '', image: assetImage('img.png') }]
  if (type === 'date') obj.dates = []
  insertField(obj, index)
}
function insertField(field, index) {
  const current = currentFields.value
  const globalIndex = index >= current.length ? (current.length ? store.fields.indexOf(current[current.length - 1]) + 1 : store.fields.length) : store.fields.indexOf(current[index])
  store.fields.splice(globalIndex, 0, field)
}
function startFieldType(event, type) {
  fieldDrag.value = { kind: 'new', type };
  event.dataTransfer.effectAllowed = 'copy'; event.dataTransfer.setData('text/plain', type)
}
function startExistingField(event, index) {
  fieldDrag.value = { kind: 'field', index };
  event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(index))
}
function finishFieldDrag() {
  fieldDrag.value = null; fieldInsert.value = null
}
function dropFieldAt(index) {
  const data = fieldDrag.value
  if (!data) { fieldInsert.value = null; return }
  if (data.kind === 'new') addField(data.type, index)
  else if (data.kind === 'field') {
    const current = currentFields.value
    const fromField = current[data.index]
    const target = current[index]
    const from = store.fields.indexOf(fromField)
    const to = target ? store.fields.indexOf(target) : store.fields.indexOf(current[current.length - 1]) + 1
    const [item] = store.fields.splice(from, 1)
    store.fields.splice(from < to ? to - 1 : to, 0, item)
  }
  finishFieldDrag()
}
function dateOptions(field) {
  return field.system && field.id === 'date' ? store.dates : (field.dates || [])
}
function addFieldDate(field) {
  const value = dateInputs.value[field.id]; if (!value) return;
  const list = dateOptions(field); if (list.some(d => d.value === value)) {
    banner.value = '日期已存在'; return
  } list.push({
    value, label: value.replaceAll('-', '/'), visible: true
  });
  list.sort((a, b) => a.value.localeCompare(b.value));
  dateInputs.value[field.id] = ''
}
function removeDate(field, index) {
  if (confirm('確定刪除這個日期？')) dateOptions(field).splice(index, 1)

}
function copyProduction() {
  const lines = ['【本週製作數量】']
  if (selectedWeek.value) lines.push(`${selectedWeek.value} ～ ${plusDays(selectedWeek.value, 6)}`)
  for (const row of productionRows.value) {
    const details = store.sizes.filter(sz => Number(row.counts[sz.id] || 0) > 0).map(sz => `${sz.name} × ${row.counts[sz.id]} 顆`)
    if (details.length) lines.push('', row.name, ...details.map(x => '・' + x))
  }
  lines.push('', '【製作總計】')
  for (const sz of store.sizes) { const count = sizeSum(sz.id); if (count) lines.push(`${sz.name}：${count} 顆`) }
  lines.push(`總計：${store.sizes.reduce((n, sz) => n + sizeSum(sz.id), 0)} 顆`)
  navigator.clipboard?.writeText(lines.join('\n')).then(() => banner.value = '已複製製作數量').catch(() => banner.value = '瀏覽器無法存取剪貼簿')
}
function copyOrder(o) {
  const text = [`訂單編號：${o.id}`, `訂購人：${o.name}`, `電話：${o.phone}`, `LINE：${o.line}`, `希望日期：${o.date}`, `取貨方式：${shippingText(o.shipping)}`, ...o.items.map(i => `${sizeLabel(i.sizeId, i.size)} ${i.name} × ${i.quantity}`), `金額：NT$${o.total}`].join('\n'); navigator.clipboard?.writeText(text).then(() => banner.value = '已複製訂單摘要').catch(() => banner.value = '無法使用剪貼簿')
}
</script>

<style>

</style>
