<template>
  <div class="wish-container">
    <div class="card wish-card" v-if="!showComplete">
      <div class="card-header">
        <span class="icon">🌟</span>
        <h2>许下一个愿望</h2>
        <p class="subtitle">把心愿轻轻放入许愿瓶，让星光为你照亮前路</p>
      </div>

      <div class="form-group">
        <textarea
          v-model="wishContent"
          class="wish-input"
          placeholder="在这里写下你的愿望...&#10;&#10;也许是关于家人的平安，&#10;也许是关于学业的进步，&#10;也许只是一个小小的心愿..."
          rows="8"
          :disabled="submitting"
        ></textarea>
        <div class="char-count">
          {{ wishContent.length }} / 500
        </div>
      </div>

      <div class="privacy-group">
        <div class="privacy-title">
          <span class="privacy-icon">🔒</span>
          <span>愿望可见性</span>
        </div>
        <div class="privacy-options">
          <label
            class="privacy-option"
            :class="{ active: isPublic }"
            @click="isPublic = true"
          >
            <input
              type="radio"
              v-model="isPublic"
              :value="true"
              class="privacy-radio"
            />
            <span class="option-content">
              <span class="option-icon">🌍</span>
              <span class="option-text">
                <span class="option-title">公开到愿望墙</span>
                <span class="option-desc">其他人可以看到并送上祝福</span>
              </span>
            </span>
          </label>
          <label
            class="privacy-option"
            :class="{ active: !isPublic }"
            @click="isPublic = false"
          >
            <input
              type="radio"
              v-model="isPublic"
              :value="false"
              class="privacy-radio"
            />
            <span class="option-content">
              <span class="option-icon">🔐</span>
              <span class="option-text">
                <span class="option-title">私密保存</span>
                <span class="option-desc">只有你自己知道这个愿望</span>
              </span>
            </span>
          </label>
        </div>
      </div>

      <div v-if="error" class="error-message">
        {{ error }}
      </div>

      <div class="form-actions">
        <button
          class="btn btn-primary submit-btn"
          @click="submitWish"
          :disabled="submitting || !wishContent.trim() || wishContent.length > 500"
        >
          <span v-if="submitting">
            <span class="btn-spinner"></span>
            许愿中...
          </span>
          <span v-else>
            ✨ 放入许愿瓶
          </span>
        </button>
      </div>

      <div class="tips">
        <p>💡 提示：无论公开还是私密，你的身份都不会被泄露</p>
        <p>🌈 公开的愿望会被展示在愿望墙，有机会收到陌生人的祝福</p>
      </div>
    </div>

    <div class="card complete-card" v-else>
      <div class="complete-content">
        <span class="complete-icon">🌠</span>
        <h2>愿望已送达</h2>
        <p>{{ resultMessage }}</p>
        <p>愿星光为你照亮前路</p>
        <div class="complete-actions">
          <button class="btn btn-secondary" @click="resetForm">
            再许一个愿
          </button>
          <button class="btn btn-primary" @click="goToWishWall" v-if="isPublic">
            去愿望墙看看
          </button>
          <button class="btn btn-primary" @click="goHome" v-else>
            回到首页
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const wishContent = ref('')
const isPublic = ref(true)
const submitting = ref(false)
const error = ref('')
const showComplete = ref(false)
const resultMessage = ref('')

async function submitWish() {
  if (!wishContent.value.trim()) {
    error.value = '请写下你的愿望'
    return
  }

  if (wishContent.value.length > 500) {
    error.value = '愿望不能超过500字'
    return
  }

  submitting.value = true
  error.value = ''

  try {
    const response = await fetch('/api/wishes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: wishContent.value,
        isPublic: isPublic.value
      })
    })

    const data = await response.json()

    if (response.ok) {
      resultMessage.value = data.message
      showComplete.value = true
    } else {
      error.value = data.error || '许愿失败，请稍后重试'
      submitting.value = false
    }
  } catch (err) {
    console.error('许愿失败:', err)
    error.value = '无法连接到服务器，请稍后重试'
    submitting.value = false
  }
}

function resetForm() {
  wishContent.value = ''
  isPublic.value = true
  showComplete.value = false
  error.value = ''
  submitting.value = false
}

function goToWishWall() {
  router.push('/wish-wall')
}

function goHome() {
  router.push('/')
}
</script>

<style scoped>
.wish-container {
  width: 100%;
  max-width: 600px;
}

.wish-card {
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
  font-size: 56px;
  display: block;
  margin-bottom: 15px;
}

.card-header h2 {
  color: #333;
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 10px;
}

.subtitle {
  color: #666;
  font-size: 15px;
  line-height: 1.6;
}

.form-group {
  margin-bottom: 25px;
  position: relative;
}

.wish-input {
  width: 100%;
  padding: 20px;
  border: 2px solid #e0e0e0;
  border-radius: 15px;
  font-size: 16px;
  font-family: inherit;
  resize: none;
  transition: all 0.3s ease;
  line-height: 1.8;
  background: #fafafa;
}

.wish-input:focus {
  outline: none;
  border-color: #f59e0b;
  background: white;
  box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.1);
}

.wish-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.wish-input::placeholder {
  color: #aaa;
  line-height: 1.8;
}

.char-count {
  position: absolute;
  bottom: 10px;
  right: 15px;
  font-size: 13px;
  color: #999;
}

.privacy-group {
  margin-bottom: 25px;
}

.privacy-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  color: #333;
  font-weight: 500;
  margin-bottom: 15px;
}

.privacy-icon {
  font-size: 18px;
}

.privacy-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.privacy-option {
  display: flex;
  align-items: flex-start;
  padding: 16px;
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  background: #fafafa;
}

.privacy-option:hover {
  border-color: #f59e0b;
  background: #fffbeb;
}

.privacy-option.active {
  border-color: #f59e0b;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  box-shadow: 0 2px 10px rgba(245, 158, 11, 0.15);
}

.privacy-radio {
  display: none;
}

.option-content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.option-icon {
  font-size: 28px;
  flex-shrink: 0;
}

.option-text {
  display: flex;
  flex-direction: column;
}

.option-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.option-desc {
  font-size: 13px;
  color: #666;
}

.error-message {
  background: #fef2f2;
  color: #dc2626;
  padding: 12px 20px;
  border-radius: 10px;
  margin-bottom: 20px;
  font-size: 14px;
  border-left: 4px solid #dc2626;
}

.form-actions {
  text-align: center;
  margin-bottom: 30px;
}

.submit-btn {
  min-width: 200px;
  font-size: 18px;
  padding: 15px 40px;
  background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);
}

.submit-btn:hover:not(:disabled) {
  box-shadow: 0 6px 20px rgba(245, 158, 11, 0.6);
}

.btn-spinner {
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 8px;
  vertical-align: middle;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.tips {
  background: linear-gradient(135deg, #fef3c7 0%, #fef9e7 100%);
  padding: 20px;
  border-radius: 15px;
  border-left: 4px solid #f59e0b;
}

.tips p {
  color: #78350f;
  font-size: 14px;
  margin-bottom: 8px;
  line-height: 1.6;
}

.tips p:last-child {
  margin-bottom: 0;
}

.complete-card {
  animation: fadeIn 0.5s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.complete-content {
  text-align: center;
  padding: 30px 20px;
}

.complete-icon {
  font-size: 72px;
  display: block;
  margin-bottom: 20px;
  animation: twinkle 1.5s ease infinite;
}

@keyframes twinkle {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(1.1); }
}

.complete-content h2 {
  color: #333;
  font-size: 28px;
  margin-bottom: 15px;
}

.complete-content p {
  color: #666;
  font-size: 16px;
  margin-bottom: 10px;
}

.complete-actions {
  margin-top: 40px;
  display: flex;
  gap: 15px;
  justify-content: center;
  flex-wrap: wrap;
}
</style>
