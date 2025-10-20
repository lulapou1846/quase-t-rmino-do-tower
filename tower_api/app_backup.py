from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import hashlib
import secrets
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
import os

app = Flask(__name__)
CORS(app)  # Permitir requisições do frontend

# Configurações
DATABASE = 'tower.db'
SECRET_KEY = secrets.token_hex(32)

# Configurações de e-mail (Gmail)
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USER = os.environ.get('EMAIL_USER', 'lucasaureliano43@gmail.com')
EMAIL_PASSWORD = os.environ.get('EMAIL_PASSWORD', '')  # Usar senha de app do Gmail

# Funções auxiliares
def get_db():
    """Conectar ao banco de dados"""
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Inicializar banco de dados"""
    conn = get_db()
    cursor = conn.cursor()
    
    # Tabela de usuários
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            company_name TEXT,
            cnpj TEXT,
            plan TEXT DEFAULT 'free',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Tabela de fichas técnicas
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS technical_sheets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            product_name TEXT NOT NULL,
            template_type TEXT NOT NULL,
            data TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # Tabela de tokens de recuperação
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS password_reset_tokens (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token TEXT UNIQUE NOT NULL,
            expires_at TIMESTAMP NOT NULL,
            used BOOLEAN DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # Criar usuário admin padrão se não existir
    cursor.execute('SELECT * FROM users WHERE email = ?', ('admin@tower.com',))
    if not cursor.fetchone():
        password_hash = hashlib.sha256('admin123'.encode()).hexdigest()
        cursor.execute('''
            INSERT INTO users (email, password, company_name, cnpj, plan)
            VALUES (?, ?, ?, ?, ?)
        ''', ('admin@tower.com', password_hash, 'Admin Tower', 'Não informado', 'premium'))
    
    conn.commit()
    conn.close()

def hash_password(password):
    """Gerar hash SHA256 da senha"""
    return hashlib.sha256(password.encode()).hexdigest()

def send_recovery_email(email, token):
    """Enviar e-mail de recuperação de senha"""
    try:
        # URL de recuperação (ajustar conforme necessário)
        recovery_url = f"https://8084-iekd5bxrzqchfo1mkg5w4-c75ab74f.manusvm.computer/reset-password?token={token}"
        
        # Criar mensagem
        msg = MIMEMultipart('alternative')
        msg['Subject'] = 'Recuperação de Senha - Tower'
        msg['From'] = EMAIL_USER
        msg['To'] = email
        
        # Corpo do e-mail em HTML
        html = f"""
        <html>
          <body style="font-family: Arial, sans-serif; background-color: #0a0e1a; color: #ffffff; padding: 20px;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #1a1f2e; border-radius: 8px; padding: 30px;">
              <h1 style="color: #3b82f6; text-align: center;">🏰 Tower</h1>
              <h2 style="color: #ffffff;">Recuperação de Senha</h2>
              <p>Olá,</p>
              <p>Você solicitou a recuperação de senha da sua conta no sistema Tower.</p>
              <p>Clique no botão abaixo para redefinir sua senha:</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="{recovery_url}" 
                   style="background-color: #3b82f6; color: white; padding: 12px 30px; 
                          text-decoration: none; border-radius: 6px; display: inline-block;
                          font-weight: bold;">
                  Redefinir Senha
                </a>
              </div>
              <p style="color: #9ca3af; font-size: 14px;">
                Ou copie e cole este link no seu navegador:<br>
                <a href="{recovery_url}" style="color: #3b82f6;">{recovery_url}</a>
              </p>
              <p style="color: #9ca3af; font-size: 14px;">
                Este link expira em 1 hora.
              </p>
              <p style="color: #9ca3af; font-size: 14px;">
                Se você não solicitou esta recuperação, ignore este e-mail.
              </p>
              <hr style="border: 1px solid #2a2f3e; margin: 30px 0;">
              <p style="color: #6b7280; font-size: 12px; text-align: center;">
                © 2025 Tower - Sistema de Gestão e Precificação
              </p>
            </div>
          </body>
        </html>
        """
        
        part = MIMEText(html, 'html')
        msg.attach(part)
        
        # Enviar e-mail
        if EMAIL_PASSWORD:
            server = smtplib.SMTP(EMAIL_HOST, EMAIL_PORT)
            server.starttls()
            server.login(EMAIL_USER, EMAIL_PASSWORD)
            server.send_message(msg)
            server.quit()
            return True
        else:
            # Modo de desenvolvimento - apenas logar
            print(f"\n{'='*60}")
            print(f"E-MAIL DE RECUPERAÇÃO (Modo Desenvolvimento)")
            print(f"{'='*60}")
            print(f"Para: {email}")
            print(f"Token: {token}")
            print(f"URL: {recovery_url}")
            print(f"{'='*60}\n")
            return True
            
    except Exception as e:
        print(f"Erro ao enviar e-mail: {str(e)}")
        return False

# Rotas da API

@app.route('/api/health', methods=['GET'])
def health():
    """Verificar se a API está funcionando"""
    return jsonify({'status': 'ok', 'message': 'Tower API is running'}), 200

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Autenticar usuário"""
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        
        if not email or not password:
            return jsonify({'error': 'Email e senha são obrigatórios'}), 400
        
        conn = get_db()
        cursor = conn.cursor()
        
        # Buscar usuário
        password_hash = hash_password(password)
        cursor.execute('''
            SELECT id, email, company_name, cnpj, plan
            FROM users 
            WHERE email = ? AND password = ?
        ''', (email, password_hash))
        
        user = cursor.fetchone()
        conn.close()
        
        if user:
            return jsonify({
                'success': True,
                'user': {
                    'id': user['id'],
                    'email': user['email'],
                    'company_name': user['company_name'],
                    'cnpj': user['cnpj'],
                    'plan': user['plan']
                }
            }), 200
        else:
            return jsonify({'error': 'Email ou senha incorretos'}), 401
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/register', methods=['POST'])
def register():
    """Registrar novo usuário"""
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        company_name = data.get('company_name', '')
        cnpj = data.get('cnpj', '')
        
        if not email or not password:
            return jsonify({'error': 'Email e senha são obrigatórios'}), 400
        
        if len(password) < 6:
            return jsonify({'error': 'A senha deve ter no mínimo 6 caracteres'}), 400
        
        conn = get_db()
        cursor = conn.cursor()
        
        # Verificar se o email já existe
        cursor.execute('SELECT id FROM users WHERE email = ?', (email,))
        if cursor.fetchone():
            conn.close()
            return jsonify({'error': 'Este email já está cadastrado'}), 400
        
        # Criar usuário
        password_hash = hash_password(password)
        cursor.execute('''
            INSERT INTO users (email, password, company_name, cnpj, plan)
            VALUES (?, ?, ?, ?, ?)
        ''', (email, password_hash, company_name, cnpj, 'free'))
        
        user_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Usuário cadastrado com sucesso',
            'user': {
                'id': user_id,
                'email': email,
                'company_name': company_name,
                'cnpj': cnpj,
                'plan': 'free'
            }
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/change-password', methods=['POST'])
def change_password():
    """Alterar senha do usuário"""
    try:
        data = request.get_json()
        email = data.get('email')
        current_password = data.get('current_password')
        new_password = data.get('new_password')
        
        if not email or not current_password or not new_password:
            return jsonify({'error': 'Todos os campos são obrigatórios'}), 400
        
        if len(new_password) < 6:
            return jsonify({'error': 'A nova senha deve ter no mínimo 6 caracteres'}), 400
        
        conn = get_db()
        cursor = conn.cursor()
        
        # Verificar senha atual
        current_hash = hash_password(current_password)
        cursor.execute('SELECT id FROM users WHERE email = ? AND password = ?', 
                      (email, current_hash))
        user = cursor.fetchone()
        
        if not user:
            conn.close()
            return jsonify({'error': 'Senha atual incorreta'}), 401
        
        # Atualizar senha
        new_hash = hash_password(new_password)
        cursor.execute('UPDATE users SET password = ? WHERE id = ?', 
                      (new_hash, user['id']))
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Senha alterada com sucesso'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/request-password-reset', methods=['POST'])
def request_password_reset():
    """Solicitar recuperação de senha"""
    try:
        data = request.get_json()
        email = data.get('email')
        
        if not email:
            return jsonify({'error': 'Email é obrigatório'}), 400
        
        conn = get_db()
        cursor = conn.cursor()
        
        # Verificar se o usuário existe
        cursor.execute('SELECT id FROM users WHERE email = ?', (email,))
        user = cursor.fetchone()
        
        if not user:
            # Por segurança, não revelar se o email existe ou não
            return jsonify({
                'success': True,
                'message': 'Se o email existir, você receberá um link de recuperação'
            }), 200
        
        # Gerar token único
        token = secrets.token_urlsafe(32)
        expires_at = datetime.now() + timedelta(hours=1)
        
        # Salvar token no banco
        cursor.execute('''
            INSERT INTO password_reset_tokens (user_id, token, expires_at)
            VALUES (?, ?, ?)
        ''', (user['id'], token, expires_at))
        
        conn.commit()
        conn.close()
        
        # Enviar e-mail
        email_sent = send_recovery_email(email, token)
        
        return jsonify({
            'success': True,
            'message': 'Se o email existir, você receberá um link de recuperação',
            'email_sent': email_sent
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/reset-password', methods=['POST'])
def reset_password():
    """Redefinir senha com token"""
    try:
        data = request.get_json()
        token = data.get('token')
        new_password = data.get('new_password')
        
        if not token or not new_password:
            return jsonify({'error': 'Token e nova senha são obrigatórios'}), 400
        
        if len(new_password) < 6:
            return jsonify({'error': 'A senha deve ter no mínimo 6 caracteres'}), 400
        
        conn = get_db()
        cursor = conn.cursor()
        
        # Verificar token
        cursor.execute('''
            SELECT user_id, expires_at, used
            FROM password_reset_tokens
            WHERE token = ?
        ''', (token,))
        
        token_data = cursor.fetchone()
        
        if not token_data:
            conn.close()
            return jsonify({'error': 'Token inválido'}), 400
        
        if token_data['used']:
            conn.close()
            return jsonify({'error': 'Token já foi utilizado'}), 400
        
        # Verificar expiração
        expires_at = datetime.fromisoformat(token_data['expires_at'])
        if datetime.now() > expires_at:
            conn.close()
            return jsonify({'error': 'Token expirado'}), 400
        
        # Atualizar senha
        new_hash = hash_password(new_password)
        cursor.execute('UPDATE users SET password = ? WHERE id = ?', 
                      (new_hash, token_data['user_id']))
        
        # Marcar token como usado
        cursor.execute('UPDATE password_reset_tokens SET used = 1 WHERE token = ?', 
                      (token,))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Senha redefinida com sucesso'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/validate-token', methods=['POST'])
def validate_token():
    """Validar token de recuperação"""
    try:
        data = request.get_json()
        token = data.get('token')
        
        if not token:
            return jsonify({'error': 'Token é obrigatório'}), 400
        
        conn = get_db()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT expires_at, used
            FROM password_reset_tokens
            WHERE token = ?
        ''', (token,))
        
        token_data = cursor.fetchone()
        conn.close()
        
        if not token_data:
            return jsonify({'valid': False, 'error': 'Token inválido'}), 200
        
        if token_data['used']:
            return jsonify({'valid': False, 'error': 'Token já foi utilizado'}), 200
        
        expires_at = datetime.fromisoformat(token_data['expires_at'])
        if datetime.now() > expires_at:
            return jsonify({'valid': False, 'error': 'Token expirado'}), 200
        
        return jsonify({'valid': True}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    init_db()
    print("\n" + "="*60)
    print("🏰 Tower API - Sistema de Gestão e Precificação")
    print("="*60)
    print("✅ Banco de dados inicializado")
    print("✅ Usuário admin criado (admin@tower.com / admin123)")
    print("🚀 API rodando em http://0.0.0.0:5000")
    print("="*60 + "\n")
    app.run(host='0.0.0.0', port=5001, debug=True)




# ========== ENDPOINTS DE FICHAS TÉCNICAS ==========

@app.route('/api/fichas', methods=['GET'])
def get_fichas():
    """Listar todas as fichas técnicas do usuário"""
    try:
        user_email = request.args.get('user_email')
        
        if not user_email:
            return jsonify({'error': 'E-mail do usuário é obrigatório'}), 400
        
        conn = get_db()
        cursor = conn.cursor()
        
        # Buscar usuário
        cursor.execute('SELECT id FROM users WHERE email = ?', (user_email,))
        user = cursor.fetchone()
        
        if not user:
            conn.close()
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        user_id = user[0]
        
        # Buscar fichas do usuário
        cursor.execute('''
            SELECT id, product_name, template_type, data, created_at, updated_at
            FROM technical_sheets
            WHERE user_id = ?
            ORDER BY updated_at DESC
        ''', (user_id,))
        
        fichas = []
        for row in cursor.fetchall():
            import json
            fichas.append({
                'id': row[0],
                'product_name': row[1],
                'template_type': row[2],
                'data': json.loads(row[3]) if row[3] else {},
                'created_at': row[4],
                'updated_at': row[5]
            })
        
        conn.close()
        
        return jsonify({
            'success': True,
            'fichas': fichas
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/fichas', methods=['POST'])
def create_ficha():
    """Criar nova ficha técnica"""
    try:
        import json
        data = request.get_json()
        
        user_email = data.get('user_email')
        product_name = data.get('product_name')
        template_type = data.get('template_type')
        ficha_data = data.get('data', {})
        
        if not user_email or not product_name or not template_type:
            return jsonify({'error': 'Dados incompletos'}), 400
        
        conn = get_db()
        cursor = conn.cursor()
        
        # Buscar usuário
        cursor.execute('SELECT id FROM users WHERE email = ?', (user_email,))
        user = cursor.fetchone()
        
        if not user:
            conn.close()
            return jsonify({'error': 'Usuário não encontrado'}), 404
        
        user_id = user[0]
        
        # Criar ficha
        cursor.execute('''
            INSERT INTO technical_sheets (user_id, product_name, template_type, data)
            VALUES (?, ?, ?, ?)
        ''', (user_id, product_name, template_type, json.dumps(ficha_data)))
        
        ficha_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Ficha técnica salva com sucesso',
            'ficha_id': ficha_id
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/fichas/<int:ficha_id>', methods=['PUT'])
def update_ficha(ficha_id):
    """Atualizar ficha técnica existente"""
    try:
        import json
        data = request.get_json()
        
        product_name = data.get('product_name')
        template_type = data.get('template_type')
        ficha_data = data.get('data', {})
        
        conn = get_db()
        cursor = conn.cursor()
        
        # Atualizar ficha
        cursor.execute('''
            UPDATE technical_sheets
            SET product_name = ?, template_type = ?, data = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ''', (product_name, template_type, json.dumps(ficha_data), ficha_id))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Ficha técnica atualizada com sucesso'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/fichas/<int:ficha_id>', methods=['DELETE'])
def delete_ficha(ficha_id):
    """Excluir ficha técnica"""
    try:
        conn = get_db()
        cursor = conn.cursor()
        
        cursor.execute('DELETE FROM technical_sheets WHERE id = ?', (ficha_id,))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Ficha técnica excluída com sucesso'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


