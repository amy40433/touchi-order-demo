<template>
    <div class="tc-editor">
        <div class="tc-stage" :style="{ cursor: dragging ? 'grabbing' : 'default' }">
            <canvas ref="viewCanvas" :width="CW" :height="CH" aria-label="圖片裁切區" @pointerdown="pointerDown"
                @pointermove="pointerMove" @pointerup="pointerUp" @pointercancel="pointerUp"
                @lostpointercapture="pointerUp" />
            <div v-if="!loaded" class="tc-stage-loading">{{ errorMessage || '正在載入圖片…' }}</div>
        </div>
        <p class="tc-hint">拖曳裁切框移動位置；拉動四角可調整範圍。四角拖曳時會維持程式設定的長寬比例。</p>
        <p v-if="errorMessage && loaded" class="tc-error">{{ errorMessage }}</p>
        <div class="tc-buttons">
            <button type="button" class="reset-btn" @click="resetCrop" :disabled="!loaded">重設範圍</button>
            <button type="button" class="confirm-btn" @click="confirmCrop" :disabled="!loaded || busy">{{ busy ? '處理中…' :
                '確認裁切' }}</button>
            <button type="button" class="delete-btn" @click="emit('cancel')">取消</button>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
const props = defineProps({ imageUrl: { type: String, required: true }, aspectRatio: { type: Number, default: 1 } })
const emit = defineEmits(['confirm', 'cancel'])
const CW = 600, CH = 440
const viewCanvas = ref(null)
const loaded = ref(false), busy = ref(false), errorMessage = ref(''), dragging = ref(false)
let photo = null, imageRect = null, crop = null, interaction = null, sequence = 0
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
// 裁切比例由父元件傳入；NaN 代表自由比例。
function ratio() { return Number.isFinite(props.aspectRatio) && props.aspectRatio > 0 ? props.aspectRatio : null }
function draw() {
    const canvas = viewCanvas.value
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, CW, CH)
    ctx.fillStyle = '#292929'; ctx.fillRect(0, 0, CW, CH)
    if (!photo || !crop || !imageRect) return
    const im = imageRect
    ctx.drawImage(photo, im.x, im.y, im.w, im.h)
    ctx.fillStyle = 'rgba(0,0,0,.55)'
    ctx.fillRect(im.x, im.y, im.w, crop.y - im.y)
    ctx.fillRect(im.x, crop.y, crop.x - im.x, crop.h)
    ctx.fillRect(crop.x + crop.w, crop.y, im.x + im.w - crop.x - crop.w, crop.h)
    ctx.fillRect(im.x, crop.y + crop.h, im.w, im.y + im.h - crop.y - crop.h)
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(crop.x, crop.y, crop.w, crop.h)
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1
    for (let i = 1; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(crop.x + crop.w * i / 3, crop.y); ctx.lineTo(crop.x + crop.w * i / 3, crop.y + crop.h); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(crop.x, crop.y + crop.h * i / 3); ctx.lineTo(crop.x + crop.w, crop.y + crop.h * i / 3); ctx.stroke()
    }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#466d8e'; ctx.lineWidth = 1.5
    for (const [x, y] of corners()) { ctx.fillRect(x - 6, y - 6, 12, 12); ctx.strokeRect(x - 6, y - 6, 12, 12) }
}
function corners() { if (!crop) return []; return [[crop.x, crop.y], [crop.x + crop.w, crop.y], [crop.x, crop.y + crop.h], [crop.x + crop.w, crop.y + crop.h]] }
async function loadImage() {
    const id = ++sequence
    loaded.value = false; errorMessage.value = ''; photo = null; crop = null; draw()
    if (!props.imageUrl) { errorMessage.value = '沒有圖片來源'; return }
    const img = new Image()
    img.onload = async () => {
        if (id !== sequence) return
        if (!img.naturalWidth || !img.naturalHeight) { errorMessage.value = '圖片尺寸無效'; return }
        photo = img
        const scale = Math.min((CW - 24) / img.naturalWidth, (CH - 24) / img.naturalHeight)
        imageRect = { w: img.naturalWidth * scale, h: img.naturalHeight * scale }
        imageRect.x = (CW - imageRect.w) / 2; imageRect.y = (CH - imageRect.h) / 2
        loaded.value = true
        await nextTick(); resetCrop()
    }
    img.onerror = () => { if (id === sequence) errorMessage.value = '圖片無法載入，請改用 JPG、PNG 或 WebP。' }
    img.src = props.imageUrl
}
function resetCrop() {
    if (!imageRect) return
    const im = imageRect, r = ratio()
    let w = im.w * .8, h = im.h * .8
    if (r) { w = Math.min(w, h * r); h = w / r }
    crop = { x: im.x + (im.w - w) / 2, y: im.y + (im.h - h) / 2, w, h }
    draw()
}
function point(e) { const rect = viewCanvas.value.getBoundingClientRect(); return { x: (e.clientX - rect.left) * CW / rect.width, y: (e.clientY - rect.top) * CH / rect.height } }
function hitTest(p) {
    if (!crop) return null
    const names = ['nw', 'ne', 'sw', 'se'], cornersList = corners()
    for (let i = 0; i < 4; i++) if (Math.hypot(p.x - cornersList[i][0], p.y - cornersList[i][1]) < 17) return names[i]
    if (p.x >= crop.x && p.x <= crop.x + crop.w && p.y >= crop.y && p.y <= crop.y + crop.h) return 'move'
    return null
}
function pointerDown(e) {
    if (!loaded.value) return
    const p = point(e), mode = hitTest(p)
    if (!mode) return
    interaction = { mode, start: p, initial: { ...crop } }
    dragging.value = true; viewCanvas.value.setPointerCapture(e.pointerId)
}
function pointerMove(e) {
    const p = point(e)
    if (!interaction) {
        const mode = hitTest(p)
        if (viewCanvas.value) viewCanvas.value.style.cursor = mode === 'move' ? 'grab' : mode ? 'nwse-resize' : 'default'
        return
    }
    const im = imageRect, old = interaction.initial, dx = p.x - interaction.start.x, dy = p.y - interaction.start.y
    if (interaction.mode === 'move') {
        crop.x = clamp(old.x + dx, im.x, im.x + im.w - crop.w)
        crop.y = clamp(old.y + dy, im.y, im.y + im.h - crop.h)
    } else {
        const mode = interaction.mode
        const anchorX = mode.includes('w') ? old.x + old.w : old.x
        const anchorY = mode.includes('n') ? old.y + old.h : old.y
        const signX = mode.includes('w') ? -1 : 1, signY = mode.includes('n') ? -1 : 1
        let w = Math.max(24, old.w + signX * dx), h = Math.max(24, old.h + signY * dy)
        const maxW = signX === 1 ? im.x + im.w - anchorX : anchorX - im.x
        const maxH = signY === 1 ? im.y + im.h - anchorY : anchorY - im.y
        const r = ratio()
        if (r) {
            // 以拖曳幅度較大的軸決定縮放，保持比例不變。
            const deltaW = signX * dx / old.w
            const deltaH = signY * dy / old.h
            const change = Math.abs(deltaW) >= Math.abs(deltaH) ? deltaW : deltaH
            const minScale = Math.min(1, Math.max(24 / old.w, 24 / old.h))
            const maxScale = Math.min(maxW / old.w, maxH / old.h)
            const scale = clamp(1 + change, Math.min(minScale, maxScale), maxScale)
            w = old.w * scale
            h = old.h * scale
        } else { w = clamp(w, Math.min(24, maxW), maxW); h = clamp(h, Math.min(24, maxH), maxH) }
        crop = { x: signX === 1 ? anchorX : anchorX - w, y: signY === 1 ? anchorY : anchorY - h, w, h }
    }
    draw()
}
function pointerUp() { interaction = null; dragging.value = false }
async function confirmCrop() {
    if (!loaded.value || !crop || !photo || busy.value) return
    busy.value = true; errorMessage.value = ''
    try {
        const im = imageRect
        const sx = (crop.x - im.x) / im.w * photo.naturalWidth
        const sy = (crop.y - im.y) / im.h * photo.naturalHeight
        const sw = crop.w / im.w * photo.naturalWidth
        const sh = crop.h / im.h * photo.naturalHeight
        const canvas = document.createElement('canvas')
        const outWidth = 800, outHeight = Math.max(1, Math.round(outWidth * crop.h / crop.w))
        canvas.width = outWidth; canvas.height = outHeight
        canvas.getContext('2d').drawImage(photo, sx, sy, sw, sh, 0, 0, outWidth, outHeight)
        let blob = null
        for (const q of [.9, .8, .7, .6, .5, .4]) {
            blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', q))
            if (blob && blob.size <= 1000 * 1024) break
        }
        if (!blob || blob.size > 1000 * 1024) throw new Error('圖片仍超過 1MB，請縮小裁切範圍或更換圖片。')
        emit('confirm', blob)
    } catch (e) { errorMessage.value = e.message || '圖片裁切失敗'; console.error(e) }
    finally { busy.value = false }
}
onMounted(loadImage)
watch(() => props.imageUrl, loadImage)
watch(() => props.aspectRatio, resetCrop)
onBeforeUnmount(() => { sequence++ })
</script>

<style scoped>

</style>
