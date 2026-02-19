// 创建测试用户账户
const axios = require('axios');

async function createTestUser() {
    try {
        const response = await axios.post('http://localhost:3000/api/auth/register', {
            username: 'userA',
            email: 'A@email.com',
            password: '123456'
        });
        console.log('用户创建成功:', response.data);
        console.log('用户ID:', response.data.user.id);
        console.log('用户名:', response.data.user.username);
        console.log('邮箱:', response.data.user.email);
    } catch (error) {
        console.error('用户创建失败:', error.response.data);
    }
}

createTestUser();
