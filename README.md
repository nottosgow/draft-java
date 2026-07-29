# ⚽ Fantasy FIFA Draft Application

A full-stack, real-time multiplayer Fantasy FIFA/EAFC drafting web application. Players can create a lobby, join drafting sessions, pick squad players turn-by-turn in a snake draft, and visualize squad lineups on an interactive football pitch.

---

## 🏗️ Architecture & Tech Stack

### **Frontend (`draft-client`)**
* **Framework**: React 19 + Vite
* **Real-time WebSockets**: `@stomp/stompjs` + `sockjs-client`
* **Styling**: Modern Vanilla CSS with dark mode aesthetic, EAFC player cards, and dynamic tactical pitch layout.
* **Server Proxy**: Configured via Vite proxy for seamless API and STOMP WebSocket routing.

### **Backend (`draft-server`)**
* **Framework & Language**: Java 21 + Spring Boot 4.1
* **Persistence & Database**: Spring Data JPA + PostgreSQL 16
* **Messaging**: Spring WebSocket with STOMP broker (`/topic/draft`)
* **Data Initialization**: Automatic player catalog seeding from CSV data on initial boot.

### **Infrastructure & Deployment**
* **Containerization**: Docker / Podman (Nginx multi-stage build for frontend, Temurin JDK 21 for backend).
* **Local Development**: Docker Compose for PostgreSQL 16.
* **Orchestration**: Kubernetes manifests in `k8s/` (PostgreSQL PVC/Service, Backend Deployment/Service, Frontend Deployment/Service).

---

## 📁 Repository Structure

```text
draft/
├── draft-client/          # React 19 + Vite frontend application
│   ├── src/               # React components & CSS styling
│   ├── Dockerfile         # Nginx production build definition
│   ├── nginx.conf         # Nginx reverse proxy configuration
│   └── vite.config.js     # Vite configuration with API proxy
├── draft-server/          # Spring Boot Java backend server
│   ├── src/               # Java source code (Controller, Service, Models, Repositories)
│   ├── Dockerfile         # Multi-stage JDK 21 container build
│   ├── mvnw / mvnw.cmd    # Maven Wrapper scripts
│   └── pom.xml            # Dependencies and plugins configuration
├── k8s/                   # Kubernetes deployment manifests
│   ├── postgres.yaml      # PostgreSQL Stateful PVC & Service
│   ├── backend.yaml       # Spring Boot Backend Deployment & Service
│   └── frontend.yaml      # React/Nginx Frontend Deployment & Service
├── docker-compose.yml     # Local PostgreSQL database Compose configuration
└── .gitignore             # Git ignore rules
```

---

## 🚀 Quick Start (Local Development)

### **Prerequisites**
* **Java 21 JDK**
* **Node.js (v20+)** & **npm**
* **Podman** or **Docker**

---

### **Step 1: Start PostgreSQL Database**

Using **Docker Compose**:
```bash
docker compose up -d
```

Or using **Podman**:
```bash
podman run -d \
  --name draft-db \
  -e POSTGRES_DB=draftdb \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  -v postgres_data:/var/lib/postgresql/data \
  postgres:16-alpine
```

---

### **Step 2: Run Backend Server**

Navigate to the `draft-server` directory and launch Spring Boot using Maven Wrapper:

```bash
cd draft-server
./mvnw spring-boot:run
```

* Backend API runs on: `http://localhost:8080`
* Hibernate will automatically create database tables and seed player data from `players.csv`.

---

### **Step 3: Run Frontend Application**

In a new terminal tab/window, navigate to `draft-client` and start Vite:

```bash
cd draft-client
npm install
npm run dev
```

* Frontend application runs on: `http://localhost:5173` (or port printed in terminal).
* Open `http://localhost:5173` in your browser to enter the draft lobby.

---

## 🐳 Docker Deployment

### **1. Build Backend Image**
```bash
docker build -t localhost/draft-server:latest ./draft-server
```

### **2. Build Frontend Image**
```bash
docker build -t localhost/draft-client:latest ./draft-client
```

---

## ☸️ Kubernetes Deployment

Deploy the entire stack to a local or cloud Kubernetes cluster (e.g., Kind, Minikube, or GKE/EKS).

### **1. Load Images into Local Cluster (Kind / Minikube)**

For **Kind**:
```bash
kind load docker-image localhost/draft-server:latest
kind load docker-image localhost/draft-client:latest
```

For **Minikube**:
```bash
minikube image load localhost/draft-server:latest
minikube image load localhost/draft-client:latest
```

### **2. Apply Kubernetes Manifests**

```bash
# 1. Deploy Database (PersistentVolumeClaim & Service)
kubectl apply -f k8s/postgres.yaml

# 2. Deploy Backend Application
kubectl apply -f k8s/backend.yaml

# 3. Deploy Frontend Application
kubectl apply -f k8s/frontend.yaml
```

### **3. Verify & Access Cluster Services**

```bash
# Check pod status
kubectl get pods

# Check services
kubectl get svc
```

To expose services locally via port-forwarding:
```bash
# Access Frontend
kubectl port-forward service/draft-client 8080:80

# Access Backend API
kubectl port-forward service/draft-server 8081:8080
```

---

## 🔌 API & WebSocket Reference

### **REST Endpoints (`/api`)**
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/draft/session` | Get current draft session state |
| `GET` | `/api/players` | Fetch all available players |
| `GET` | `/api/players/available` | Fetch unpicked players |
| `POST` | `/api/draft/participants?name={name}` | Join lobby |
| `POST` | `/api/draft/start` | Start the snake draft |
| `POST` | `/api/draft/pick?participantId={id}&playerId={pid}&slotPosition={pos}` | Make a draft selection |
| `POST` | `/api/draft/reset` | Reset session back to lobby |

### **WebSockets (`STOMP`)**
* **Endpoint**: `/ws-draft`
* **Topic Subscription**: `/topic/draft` (Broadcasts live session updates on participants joining, draft starting, and picks made).

---

## 📄 License
This project is licensed under the MIT License.
