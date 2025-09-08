// 全局变量
const PASSWORD = '123456';
const API_BASE_URL = 'https://api.guijianpan.com/waterRemoveDetail/xxmQsyByAk';
const API_KEY = '63039706012c424f86e48d84fb7fdfa6';

// DOM 元素
const loginContainer = document.getElementById('loginContainer');
const mainContainer = document.getElementById('mainContainer');
const passwordInput = document.getElementById('passwordInput');
const loginBtn = document.getElementById('loginBtn');
const loginError = document.getElementById('loginError');
const linkInput = document.getElementById('linkInput');
const parseBtn = document.getElementById('parseBtn');
const loadingSection = document.getElementById('loadingSection');
const resultSection = document.getElementById('resultSection');
const errorSection = document.getElementById('errorSection');
const videoTitle = document.getElementById('videoTitle');
const coverImage = document.getElementById('coverImage');
const downloadVideo = document.getElementById('downloadVideo');
const downloadCover = document.getElementById('downloadCover');
const errorText = document.getElementById('errorText');

// 当前解析的数据
let currentVideoData = null;

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    // 检查是否已经登录
    if (localStorage.getItem('isLoggedIn') === 'true') {
        showMainInterface();
    }
    
    // 绑定事件
    bindEvents();
});

// 绑定事件
function bindEvents() {
    // 登录相关事件
    loginBtn.addEventListener('click', handleLogin);
    passwordInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleLogin();
        }
    });
    
    // 解析相关事件
    parseBtn.addEventListener('click', handleParse);
    linkInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleParse();
        }
    });
    linkInput.addEventListener('input', function() {
        hideAllSections();
    });
    
    // 新增按钮事件
    const clearBtn = document.getElementById('clearBtn');
    const pasteBtn = document.getElementById('pasteBtn');
    
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            linkInput.value = '';
            hideAllSections();
        });
    }
    
    if (pasteBtn) {
        pasteBtn.addEventListener('click', async function() {
            try {
                const text = await navigator.clipboard.readText();
                linkInput.value = text;
            } catch (err) {
                console.log('无法访问剪贴板:', err);
            }
        });
    }
    
    // 下载相关事件
    downloadVideo.addEventListener('click', function() {
        if (currentVideoData && currentVideoData.url) {
            downloadFile(currentVideoData.url, getVideoFileName());
        }
    });
    
    downloadCover.addEventListener('click', function() {
        if (currentVideoData && currentVideoData.cover) {
            downloadFile(currentVideoData.cover, getCoverFileName());
        }
    });
}

// 处理登录
function handleLogin() {
    const password = passwordInput.value.trim();
    
    if (password === '') {
        showLoginError('请输入密码');
        return;
    }
    
    if (password === PASSWORD) {
        localStorage.setItem('isLoggedIn', 'true');
        showMainInterface();
        hideLoginError();
    } else {
        showLoginError('密码错误，请重试');
        passwordInput.value = '';
        passwordInput.focus();
    }
}

// 显示主界面
function showMainInterface() {
    loginContainer.classList.add('hidden');
    mainContainer.classList.remove('hidden');
}

// 显示登录错误
function showLoginError(message) {
    loginError.textContent = message;
    loginError.classList.add('show');
}

// 隐藏登录错误
function hideLoginError() {
    loginError.classList.remove('show');
}

// 处理解析
async function handleParse() {
    const inputText = linkInput.value.trim();
    
    if (inputText === '') {
        showError('请输入分享链接');
        return;
    }
    
    // 提取链接
    const extractedLink = extractLink(inputText);
    if (!extractedLink) {
        showError('未找到有效的链接，请检查输入内容');
        return;
    }
    
    // 显示加载状态
    showLoading();
    
    try {
        // 调用API
        const result = await callAPI(extractedLink);
        
        if (result && result.code === '10000' && result.content) {
            currentVideoData = result.content;
            showResult(result.content);
        } else {
            showError(result?.msg || '解析失败，请检查链接是否正确');
        }
    } catch (error) {
        console.error('API调用失败:', error);
        showError('网络请求失败，请稍后重试');
    }
}

// 提取链接的正则表达式
function extractLink(text) {
    // 匹配 http 或 https 开头的链接
    const urlRegex = /https?:\/\/[^\s\u4e00-\u9fa5]+/g;
    const matches = text.match(urlRegex);
    
    if (matches && matches.length > 0) {
        // 返回第一个匹配的链接
        return matches[0];
    }
    
    return null;
}

// 调用API - 通过本地代理服务器解决跨域问题
async function callAPI(link) {
    // 使用本地代理服务器
    const proxyUrl = `/api/proxy?link=${encodeURIComponent(link)}`;
    
    try {
        const response = await fetch(proxyUrl, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return data;
        
    } catch (error) {
        console.error('代理API调用失败:', error);
        throw new Error('网络请求失败，请检查网络连接或稍后重试');
    }
}

// 显示加载状态
function showLoading() {
    hideAllSections();
    loadingSection.classList.remove('hidden');
}

// 显示解析结果
function showResult(data) {
    hideAllSections();
    
    // 设置标题
    videoTitle.textContent = data.title || '未知标题';
    
    // 设置封面
    if (data.cover) {
        coverImage.src = data.cover;
        coverImage.style.display = 'block';
    } else {
        coverImage.style.display = 'none';
    }
    
    // 显示结果区域
    resultSection.classList.remove('hidden');
}

// 显示错误信息
function showError(message) {
    hideAllSections();
    errorText.textContent = message;
    errorSection.classList.remove('hidden');
}

// 隐藏所有状态区域
function hideAllSections() {
    loadingSection.classList.add('hidden');
    resultSection.classList.add('hidden');
    errorSection.classList.add('hidden');
}

// 下载文件
function downloadFile(url, filename) {
    // 使用代理服务器下载，避免403错误
    const proxyUrl = `/download/?url=${encodeURIComponent(url)}`;
    
    // 创建一个临时的 a 标签
    const link = document.createElement('a');
    link.href = proxyUrl;
    link.download = filename;
    link.target = '_blank';
    
    // 添加到页面并触发点击
    document.body.appendChild(link);
    link.click();
    
    // 移除临时元素
    document.body.removeChild(link);
}

// 获取视频文件名
function getVideoFileName() {
    const title = currentVideoData?.title || '视频';
    const cleanTitle = title.replace(/[\\/:*?"<>|#]/g, '').substring(0, 50);
    const timestamp = new Date().getTime();
    return `${cleanTitle}_${timestamp}.mp4`;
}

// 获取封面文件名
function getCoverFileName() {
    const title = currentVideoData?.title || '封面';
    const cleanTitle = title.replace(/[\\/:*?"<>|#]/g, '').substring(0, 50);
    const timestamp = new Date().getTime();
    return `${cleanTitle}_cover_${timestamp}.jpg`;
}

// 图片加载错误处理
coverImage.addEventListener('error', function() {
    this.style.display = 'none';
    console.error('封面图片加载失败');
});

// 图片加载成功处理
coverImage.addEventListener('load', function() {
    console.log('封面图片加载成功');
});

// 添加一些实用的工具函数

// 复制文本到剪贴板
function copyToClipboard(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            console.log('复制成功');
        }).catch(err => {
            console.error('复制失败:', err);
        });
    } else {
        // 兼容旧浏览器
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand('copy');
            console.log('复制成功');
        } catch (err) {
            console.error('复制失败:', err);
        }
        document.body.removeChild(textArea);
    }
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 检查URL是否有效
function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

// 添加键盘快捷键支持
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + Enter 快速解析
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (!mainContainer.classList.contains('hidden')) {
            handleParse();
        }
    }
    
    // ESC 键清空输入
    if (e.key === 'Escape') {
        if (!mainContainer.classList.contains('hidden')) {
            linkInput.value = '';
            hideAllSections();
            linkInput.focus();
        }
    }
});