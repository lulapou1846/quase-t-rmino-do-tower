import Sidebar from '../components/Sidebar';
import { BarChart3, TrendingUp, Package, DollarSign } from 'lucide-react';

export default function Dashboard() {
  return (
    <div className="flex h-screen bg-background" style={{padding: "10px", paddingLeft: "0"}}>
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        <div className="p-8">
          <h1 className="text-3xl font-bold text-white mb-8">Dashboard</h1>
          
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Package className="w-6 h-6 text-primary" />
                </div>
                <span className="text-2xl font-bold text-white">0</span>
              </div>
              <h3 className="text-sm font-medium text-muted-foreground">Total de Produtos</h3>
            </div>
            
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-lg bg-chart-3/10 flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-chart-3" />
                </div>
                <span className="text-2xl font-bold text-white">0</span>
              </div>
              <h3 className="text-sm font-medium text-muted-foreground">Categorias Ativas</h3>
            </div>
            
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-lg bg-chart-2/10 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-chart-2" />
                </div>
                <span className="text-2xl font-bold text-white">R$ 0,00</span>
              </div>
              <h3 className="text-sm font-medium text-muted-foreground">Total de Vendas</h3>
            </div>
            
            <div className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-lg bg-chart-4/10 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-chart-4" />
                </div>
                <span className="text-2xl font-bold text-white">0%</span>
              </div>
              <h3 className="text-sm font-medium text-muted-foreground">Margem Média</h3>
            </div>
          </div>
          
          {/* Welcome Message */}
          <div className="bg-card border border-border rounded-lg p-8 text-center">
            <h2 className="text-2xl font-bold text-white mb-4">
              Bem-vindo ao Tower! 🎉
            </h2>
            <p className="text-muted-foreground mb-6">
              Comece cadastrando seus produtos e insumos para começar a usar o sistema de precificação.
            </p>
            <div className="flex gap-4 justify-center">
              <a
                href="/cadastramento"
                className="px-6 py-3 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors font-medium"
              >
                Cadastrar Produtos
              </a>
              <a
                href="/ficha-tecnica"
                className="px-6 py-3 bg-secondary text-white rounded-md hover:bg-secondary/90 transition-colors font-medium"
              >
                Ver Ficha Técnica
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

