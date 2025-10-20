# Guia de Deployment Permanente - Sistema Tower

**Autor:** Manus AI  
**Data:** 18 de Outubro de 2025

## 1. Introdução

Este documento fornece as instruções completas para acessar e gerenciar a aplicação **Tower**, que foi implantada de forma permanente neste ambiente. A implantação utiliza serviços `systemd` para garantir que os componentes de backend e frontend sejam executados continuamente e reiniciados automaticamente em caso de falhas ou após a reinicialização do servidor.

## 2. Acesso ao Sistema

O sistema Tower está totalmente operacional e pode ser acessado através do seguinte endereço:

- **URL de Acesso:** [https://8090-iekd5bxrzqchfo1mkg5w4-c75ab74f.manusvm.computer](https://8090-iekd5bxrzqchfo1mkg5w4-c75ab74f.manusvm.computer)

### Credenciais de Administrador

Para acesso com privilégios de administrador e plano **Premium**, utilize as seguintes credenciais:

| Campo    | Valor                |
| :------- | :------------------- |
| **E-mail** | `admin@tower.com`    |
| **Senha**  | `admin123`           |

## 3. Gerenciamento dos Serviços (Systemd)

Os processos do backend (API Flask) e do frontend (Servidor Node.js) são gerenciados pelo `systemd`. Abaixo estão os comandos essenciais para a manutenção dos serviços.

### 3.1. Backend (`tower-backend.service`)

O serviço do backend é responsável pela API e comunicação com o banco de dados.

| Ação              | Comando                                                 |
| :---------------- | :------------------------------------------------------ |
| **Verificar Status**  | `sudo systemctl status tower-backend.service --no-pager`  |
| **Parar Serviço**     | `sudo systemctl stop tower-backend.service`             |
| **Iniciar Serviço**   | `sudo systemctl start tower-backend.service`            |
| **Reiniciar Serviço** | `sudo systemctl restart tower-backend.service`          |

### 3.2. Frontend (`tower-frontend.service`)

O serviço do frontend é responsável por servir a interface de usuário (React).

| Ação              | Comando                                                  |
| :---------------- | :------------------------------------------------------- |
| **Verificar Status**  | `sudo systemctl status tower-frontend.service --no-pager`  |
| **Parar Serviço**     | `sudo systemctl stop tower-frontend.service`             |
| **Iniciar Serviço**   | `sudo systemctl start tower-frontend.service`            |
| **Reiniciar Serviço** | `sudo systemctl restart tower-frontend.service`          |

Ambos os serviços estão configurados para iniciar automaticamente (`enabled`) durante o boot do sistema.

## 4. Verificação de Logs

Os logs de execução de ambos os serviços são armazenados em arquivos para facilitar a depuração e o monitoramento.

- **Logs do Backend:**
  - `/home/ubuntu/tower_api/api.log`

- **Logs do Frontend:**
  - `/home/ubuntu/tower_app/frontend.log`

Para visualizar os logs em tempo real, você pode usar o comando `tail -f`:

```bash
# Exemplo para o backend
tail -f /home/ubuntu/tower_api/api.log
```

## 5. Estrutura de Arquivos

Os arquivos da aplicação estão localizados nos seguintes diretórios:

- **Diretório do Backend:** `/home/ubuntu/tower_api/`
- **Diretório do Frontend:** `/home/ubuntu/tower_app/`
- **Arquivos de Serviço:** `/etc/systemd/system/`

## 6. Conclusão

A implantação permanente do sistema Tower está concluída. A aplicação está robusta, resiliente a reinicializações e pronta para uso contínuo. Este guia fornece as informações necessárias para a sua manutenção básica. Se precisar de mais assistência, estou à disposição.

