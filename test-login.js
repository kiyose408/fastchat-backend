// 测试用户登录
const axios = require('axios');

async function testLogin() {
    try {
        const response = await axios.post('http://localhost:3000/api/auth/login', {
            username: 'testuser',
            password: 'password123'
        });
        console.log('登录成功:', response.data);
        
        // 保存 token 用于后续测试
        const token = response.data.token;
        console.log('Token:', token);
        
        // 测试获取用户信息
        await testGetUserInfo(token);
        
        // 测试获取好友列表
        await testGetFriends(token);
        
    } catch (error) {
        console.error('登录失败:', error.response.data);
    }
}

async function testGetUserInfo(token) {
    try {
        const response = await axios.get('http://localhost:3000/api/users/me', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        console.log('获取用户信息成功:', response.data);
    } catch (error) {
        console.error('获取用户信息失败:', error.response.data);
    }
}

async function testGetFriends(token) {
    try {
        const response = await axios.get('http://localhost:3000/api/friends', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        console.log('获取好友列表成功:', response.data);
    } catch (error) {
        console.error('获取好友列表失败:', error.response.data);
    }
}

testLogin();