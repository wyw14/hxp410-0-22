<template>
  <div class="wish-wall-container">
    <div class="card wall-card">
      <div class="card-header">
        <span class="icon">🏮</span>
        <h2>愿望墙</h2>
        <p class="subtitle">这里承载着许多人的心愿，选一个送上祝福吧</p>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>正在收集愿望...</p>
      </div>

      <div v-else-if="wishes.length === 0" class="empty-state">
        <span class="empty-icon">🌙</span>
        <p>愿望墙还是空的</p>
        <p class="empty-subtitle">成为第一个许下心愿的人吧</p>
        <button class="btn btn-primary" @click="goToWish">
          去许愿
        </button>
      </div>

      <div v-else class="wish-list">
        <div
          class="wish-item"
          v-for="wish in wishes"
          :key="wish.id"
          @click="openWishDetail(wish)"
        >
          <div class="wish-content">
            <span class="wish-quote">"</span>
            <p class="wish-text">{{ wish.content }}</p>
          </div>
          <div class="wish-footer">
            <span class="blessing-badge">
              <span class="blessing-icon">💝</span>
              {{ wish.blessingCount }} 份祝福
            </span>
            <span class="wish-date">{{ formatDate(wish.createdAt) }}</span>
          </div>
        </div>
      </div>

      <div class="card-actions">
        <button class="btn btn-primary" @click="goToWish">
          ✨ 我也要许愿
        </button>
      </div>
    </div>

    <transition name="fade">
      <div v-if="selectedWish" class="modal-overlay" @click.self="closeWishDetail">
        <div class="modal-card">
          <button class="modal-close" @click="closeWishDetail">×</button>

          <div class="modal-header">
            <span class="modal-icon">🌟</span>
            <h3>一个美好的愿望</h3>
          </div>

          <div class="modal-wish-content">
            <span class="wish-quote-large">"</span>
            <p class="modal-wish-text">{{ selectedWish.content }}</p>
          </div>

          <div class="blessing-section">
            <div class="blessing-header">
              <h4>
                <span class="blessing-title-icon">💝</span>
                祝福 ({{ currentBlessingCount }})
              </h4>
            </div>

            <div v-if="blessingsLoading" class="blessings-loading">
              <div class="small-spinner"></div>
              <span>加载祝福中...</span>
            </div>

            <div v-else-if="blessings.length === 0" class="no-blessings">
              <p>还没有人送上祝福，成为第一个吧~</p>
            </div>

            <div v-else class="blessings-list">
              <div class="blessing-item" v-for="blessing in blessings" :key="blessing.id">
                <span class="blessing-dot">💫</span>
                <div class="blessing-content">
                  <p class="blessing-text">{{ blessing.content }}</p>
                  <span class="blessing-time">{{ formatDate(blessing.createdAt) }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="send-blessing-section">
            <div class="form-group">
              <textarea
                v-model="blessingContent"
                class="blessing-input"
                placeholder="写下你想送的祝福..."
                rows="3"
                :disabled="submittingBlessing"
              ></textarea>
              <div class="char-count-blessing">
                {{ blessingContent.length }} / 200
              </div>
            </div>

            <div v-if="blessingError" class="error-message-small">
              {{ blessingError }}
            </div>

            <div v-if="blessingSuccess" class="success-message">
              ✅ 你的祝福已送达！
            </div>

            <button
              class="btn btn-primary send-blessing-btn"
              @click="sendBlessing"
              :disabled="submittingBlessing || !blessingContent.trim() || blessingContent.length > 200"
            >
              <span v-if="submittingBlessing">
                <span class="btn-spinner"></span>
                发送中...
              </span>
              <span v-else>
                💖 送出祝福
              </span>
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(true)
const wishes = ref([])

const selectedWish = ref(null)
const blessings = ref([])
const blessingsLoading = ref(false)
const blessingContent = ref('')
const submittingBlessing = ref(false)
const blessingError = ref('')
const blessingSuccess = ref(false)
const currentBlessingCount = ref(0)

async function fetchWishes() {
  loading.value = true
  try {
    const response = await fetch('/api/wishes/public')
    const data = await response.json()
    wishes.value = data.wishes
  } catch (error) {
    console.error('获取愿望墙失败:', error)
    wishes.value = []
  } finally {
    loading.value = false
  }
}

async function openWishDetail(wish) {
  selectedWish.value = wish
  currentBlessingCount.value = wish.blessingCount
  blessingContent.value = ''
  blessingError.value = ''
  blessingSuccess.value = false
  blessings.value = []

  blessingsLoading.value = true
  try {
    const response = await fetch(`/api/wishes/${wish.id}/blessings`)
    const data = await response.json()
    blessings.value = data.blessings
  } catch (error) {
    console.error('获取祝福列表失败:', error)
    blessings.value = []
  } finally {
    blessingsLoading.value = false
  }
}

function closeWishDetail() {
  selectedWish.value = null
  blessings.value = []
  blessingContent.value = ''
  blessingError.value = ''
  blessingSuccess.value = false
}

async function sendBlessing() {
  if (!blessingContent.value.trim()) {
    blessingError.value = '请写下你的祝福'
    return
  }

  if (blessingContent.value.length > 200) {
    blessingError.value = '祝福不能超过200字'
    return
  }

  submittingBlessing.value = true
  blessingError.value = ''
  blessingSuccess.value = false

  try {
    const response = await fetch(`/api/wishes/${selectedWish.value.id}/blessings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: blessingContent.value
      })
    })

    const data = await response.json()

    if (response.ok) {
      blessingSuccess.value = true
      currentBlessingCount.value = data.blessingCount
      blessings.value.unshift(data.blessing)

      const wishIndex = wishes.value.findIndex(w => w.id === selectedWish.value.id)
      if (wishIndex !== -1) {
        wishes.value[wishIndex].blessingCount = data.blessingCount
      }

      setTimeout(() => {
        blessingSuccess.value = false
      }, 2000)

      blessingContent.value = ''
    } else {
      blessingError.value = data.error || '送祝福失败，请稍后重试'
    }
  } catch (err) {
    console.error('送祝福失败:', err)
    blessingError.value = '无法连接到服务器，请稍后重试'
  } finally {
    submittingBlessing.value = false
  }
}

function formatDate(dateString) {
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor(diff / (1000 * 60))

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

function goToWish() {
  router.push('/wish')
}

onMounted(() => {
  fetchWishes()
})
</script>

<style scoped>
.wish-wall-container {
  width: 100%;
  max-width: 700px;
}

.wall-card {
  animation: slideUp 0.6s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card-header {
  text-align: center;
  margin-bottom: 30px;
}

.icon {
  font-size: 48px;
  display: block;
  margin-bottom: 10px;
}

.card-header h2 {
  color: #333;
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 10px;
}

.subtitle {
  color: #666;
  font-size: 15px;
}

.loading {
  text-align: center;
  padding: 60px 20px;
  color: #666;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(245, 158, 11, 0.3);
  border-top-color: #f59e0b;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.empty-state {
  text-align: center;
  padding: 50px 20px;
}

.empty-icon {
  font-size: 64px;
  display: block;
  margin-bottom: 20px;
}

.empty-state p {
  color: #666;
  font-size: 16px;
  margin-bottom: 10px;
}

.empty-subtitle {
  color: #999 !important;
  font-size: 14px !important;
  margin-bottom: 30px !important;
}

.wish-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: 500px;
  overflow-y: auto;
  padding-right: 5px;
}

.wish-list::-webkit-scrollbar {
  width: 6px;
}

.wish-list::-webkit-scrollbar-track {
  background: #f0f0f0;
  border-radius: 3px;
}

.wish-list::-webkit-scrollbar-thumb {
  background: #f59e0b;
  border-radius: 3px;
}

.wish-item {
  background: linear-gradient(135deg, #fef3c7 0%, #fffbeb 100%);
  border-radius: 15px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.wish-item:hover {
  transform: translateY(-2px);
  border-color: #f59e0b;
  box-shadow: 0 8px 25px rgba(245, 158, 11, 0.15);
}

.wish-content {
  position: relative;
  margin-bottom: 15px;
}

.wish-quote {
  font-size: 40px;
  color: #f59e0b;
  opacity: 0.3;
  position: absolute;
  top: -15px;
  left: -5px;
  line-height: 1;
}

.wish-text {
  font-size: 16px;
  line-height: 1.8;
  color: #333;
  padding-left: 25px;
}

.wish-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-left: 25px;
}

.blessing-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(245, 158, 11, 0.2);
  color: #b45309;
  padding: 5px 12px;
  border-radius: 15px;
  font-size: 13px;
  font-weight: 500;
}

.blessing-icon {
  font-size: 14px;
}

.wish-date {
  font-size: 13px;
  color: #999;
}

.card-actions {
  margin-top: 30px;
  text-align: center;
  padding-top: 25px;
  border-top: 1px solid #eee;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(5px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  padding: 20px;
}

.modal-card {
  background: white;
  border-radius: 20px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 30px;
  position: relative;
  animation: modalIn 0.3s ease;
}

@keyframes modalIn {
  from {
    opacity: 0;
    transform: scale(0.9) translateY(20px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.modal-close {
  position: absolute;
  top: 15px;
  right: 20px;
  background: none;
  border: none;
  font-size: 28px;
  color: #999;
  cursor: pointer;
  transition: color 0.3s ease;
  line-height: 1;
}

.modal-close:hover {
  color: #333;
}

.modal-header {
  text-align: center;
  margin-bottom: 25px;
}

.modal-icon {
  font-size: 40px;
  display: block;
  margin-bottom: 10px;
}

.modal-header h3 {
  color: #333;
  font-size: 20px;
  font-weight: 600;
}

.modal-wish-content {
  position: relative;
  background: linear-gradient(135deg, #fef3c7 0%, #fffbeb 100%);
  border-radius: 15px;
  padding: 25px;
  margin-bottom: 25px;
}

.wish-quote-large {
  font-size: 50px;
  color: #f59e0b;
  opacity: 0.3;
  position: absolute;
  top: -10px;
  left: 10px;
  line-height: 1;
}

.modal-wish-text {
  font-size: 17px;
  line-height: 1.8;
  color: #333;
  padding-left: 30px;
  font-style: italic;
}

.blessing-section {
  margin-bottom: 25px;
}

.blessing-header {
  margin-bottom: 15px;
}

.blessing-header h4 {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #333;
  font-size: 16px;
  font-weight: 600;
}

.blessing-title-icon {
  font-size: 18px;
}

.blessings-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  color: #999;
  font-size: 14px;
}

.small-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(245, 158, 11, 0.3);
  border-top-color: #f59e0b;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.no-blessings {
  text-align: center;
  padding: 20px;
  color: #999;
  font-size: 14px;
  background: #fafafa;
  border-radius: 10px;
}

.blessings-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 200px;
  overflow-y: auto;
}

.blessings-list::-webkit-scrollbar {
  width: 4px;
}

.blessings-list::-webkit-scrollbar-track {
  background: #f0f0f0;
  border-radius: 2px;
}

.blessings-list::-webkit-scrollbar-thumb {
  background: #fbbf24;
  border-radius: 2px;
}

.blessing-item {
  display: flex;
  gap: 10px;
  background: #fafafa;
  padding: 12px 15px;
  border-radius: 10px;
}

.blessing-dot {
  font-size: 16px;
  flex-shrink: 0;
  margin-top: 2px;
}

.blessing-content {
  flex: 1;
}

.blessing-text {
  font-size: 14px;
  line-height: 1.6;
  color: #333;
  margin-bottom: 5px;
}

.blessing-time {
  font-size: 12px;
  color: #999;
}

.send-blessing-section {
  border-top: 1px solid #eee;
  padding-top: 20px;
}

.form-group {
  margin-bottom: 12px;
  position: relative;
}

.blessing-input {
  width: 100%;
  padding: 12px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  font-size: 14px;
  font-family: inherit;
  resize: none;
  transition: all 0.3s ease;
  line-height: 1.6;
  background: #fafafa;
}

.blessing-input:focus {
  outline: none;
  border-color: #f59e0b;
  background: white;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.1);
}

.blessing-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.blessing-input::placeholder {
  color: #aaa;
}

.char-count-blessing {
  position: absolute;
  bottom: 8px;
  right: 12px;
  font-size: 12px;
  color: #999;
}

.error-message-small {
  background: #fef2f2;
  color: #dc2626;
  padding: 8px 15px;
  border-radius: 8px;
  margin-bottom: 12px;
  font-size: 13px;
}

.success-message {
  background: #ecfdf5;
  color: #059669;
  padding: 8px 15px;
  border-radius: 8px;
  margin-bottom: 12px;
  font-size: 13px;
}

.send-blessing-btn {
  width: 100%;
  background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);
}

.send-blessing-btn:hover:not(:disabled) {
  box-shadow: 0 6px 20px rgba(245, 158, 11, 0.6);
}

.btn-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 8px;
  vertical-align: middle;
}
</style>
