const http = require('http');

const loginData = JSON.stringify({
    email: 'test@test.com',
    password: 'password123'
});

const loginOptions = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': loginData.length
    }
};

const req = http.request(loginOptions, res => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(body);
            if (json.success && json.token) {
                console.log('✅ Login Successful');
                testGetMe(json.token);
            } else {
                console.log('❌ Login Failed: ' + body);
            }
        } catch (e) {
            console.log('❌ Error parsing login response: ' + body);
        }
    });
});

req.on('error', error => console.error(error));
req.write(loginData);
req.end();

function testGetMe(token) {
    const options = {
        hostname: 'localhost',
        port: 5000,
        path: '/api/auth/me',
        method: 'GET',
        headers: {
            'Authorization': 'Bearer ' + token
        }
    };

    const req = http.request(options, res => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
            try {
                const json = JSON.parse(body);
                if (json.success && json.user) {
                    console.log('✅ Protected Route (/me) Success!');
                    console.log('User:', JSON.stringify(json.user, null, 2));
                } else {
                    console.log('❌ Protected Route Failed: ' + body);
                }
            } catch (e) {
                console.log('❌ Error parsing /me response: ' + body);
            }
        });
    });

    req.on('error', error => console.error(error));
    req.end();
}
