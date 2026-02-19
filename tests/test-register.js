// 测试用户注册
const axios = require('axios');

async function testRegister() {
    try {
        const response = await axios.post('http://localhost:3000/api/auth/register', {
            username: 'testuser',
            email: 'test@example.com',
            password: 'password123'
        });
        console.log('注册成功:', response.data);
    } catch (error) {
        console.error('注册失败:', error.response.data);
    }
}

testRegister();
