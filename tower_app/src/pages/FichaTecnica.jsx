import React, { useState, useEffect } from 'react';
import { Save, Search, Edit2, Trash2, Plus } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ModalSalvarFicha from '../components/ModalSalvarFicha';
import storage from '../services/storage';

export default function FichaTecnica() {
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [tipoFicha, setTipoFicha] = useState('Produto');
  const [modalOpen, setModalOpen] = useState(false);
  const [saveMessage, setSaveMessage] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [filteredItems, setFilteredItems] = useState([]);
  
  // Novos estados para itens da tabela
  const [tableItems, setTableItems] = useState([]);
  const [embalagemItems, setEmbalagemItems] = useState([]);
  const [searchingRow, setSearchingRow] = useState(null);
  const [searchingSection, setSearchingSection] = useState(null); // 'main' ou 'embalagem'
  const [rowSearchTerm, setRowSearchTerm] = useState('');
  const [rowFilteredItems, setRowFilteredItems] = useState([]);

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = () => {
    try {
      const allItems = storage.getItems();
      setItems(allItems);
      
      if (allItems.length > 0 && !selectedItem) {
        setSelectedItem(allItems[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar itens:', error);
    }
  };

  const handleItemSelect = (item) => {
    setSelectedItem(item);
    setSearchTerm('');
    setShowDropdown(false);
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    if (value.length >= 1) {
      const filtered = items.filter(item => {
        const searchLower = value.toLowerCase();
        const codigoMatch = item.codigo.toString().includes(searchLower);
        const descricaoMatch = item.descricao.toLowerCase().includes(searchLower);
        return codigoMatch || descricaoMatch;
      });
      setFilteredItems(filtered);
      setShowDropdown(filtered.length > 0);
    } else {
      setFilteredItems([]);
      setShowDropdown(false);
    }
  };

  // Função para abrir pesquisa em uma linha específica
  const handleRowSearchOpen = (index, section) => {
    setSearchingRow(index);
    setSearchingSection(section);
    setRowSearchTerm('');
    setRowFilteredItems([]);
  };

  // Função para pesquisar itens na linha
  const handleRowSearchChange = (value) => {
    setRowSearchTerm(value);
    
    if (value.length >= 1) {
      const filtered = items.filter(item => {
        const searchLower = value.toLowerCase();
        const codigoMatch = item.codigo.toString().includes(searchLower);
        const descricaoMatch = item.descricao.toLowerCase().includes(searchLower);
        return codigoMatch || descricaoMatch;
      });
      setRowFilteredItems(filtered);
    } else {
      setRowFilteredItems([]);
    }
  };

  // Função para selecionar item em uma linha
  const handleRowItemSelect = (item, index, section) => {
    const newItem = {
      ...item,
      quantidade: 1,
      total: parseFloat(item.custoUnitario) || 0
    };

    if (section === 'main') {
      const newTableItems = [...tableItems];
      newTableItems[index] = newItem;
      setTableItems(newTableItems);
    } else {
      const newEmbalagemItems = [...embalagemItems];
      newEmbalagemItems[index] = newItem;
      setEmbalagemItems(newEmbalagemItems);
    }

    setSearchingRow(null);
    setSearchingSection(null);
    setRowSearchTerm('');
    setRowFilteredItems([]);
  };

  // Função para atualizar quantidade
  const handleQuantityChange = (index, section, quantidade) => {
    const qtd = parseFloat(quantidade) || 0;
    
    if (section === 'main') {
      const newTableItems = [...tableItems];
      if (newTableItems[index]) {
        newTableItems[index].quantidade = qtd;
        newTableItems[index].total = qtd * (parseFloat(newTableItems[index].custoUnitario) || 0);
        setTableItems(newTableItems);
      }
    } else {
      const newEmbalagemItems = [...embalagemItems];
      if (newEmbalagemItems[index]) {
        newEmbalagemItems[index].quantidade = qtd;
        newEmbalagemItems[index].total = qtd * (parseFloat(newEmbalagemItems[index].custoUnitario) || 0);
        setEmbalagemItems(newEmbalagemItems);
      }
    }
  };

  // Função para remover item
  const handleRemoveItem = (index, section) => {
    if (section === 'main') {
      const newTableItems = [...tableItems];
      newTableItems[index] = null;
      setTableItems(newTableItems);
    } else {
      const newEmbalagemItems = [...embalagemItems];
      newEmbalagemItems[index] = null;
      setEmbalagemItems(newEmbalagemItems);
    }
  };

  // Função para obter cor do tipo de item
  const getItemColor = (tipo) => {
    switch (tipo) {
      case 'Produto':
        return 'text-white';
      case 'Insumo':
        return 'text-yellow-400';
      case 'Fabricação':
        return 'text-blue-400';
      case 'Beneficiamento':
        return 'text-green-400';
      default:
        return 'text-white';
    }
  };

  const handleSaveFicha = async (templateType) => {
    try {
      const fichas = JSON.parse(localStorage.getItem('fichasTecnicas') || '[]');
      
      const novaFicha = {
        id: Date.now(),
        productName: selectedItem?.descricao || 'Nova Ficha',
        productCode: selectedItem?.codigo || '000',
        templateType: templateType,
        custoProducao: parseFloat(selectedItem?.custoUnitario) || 0,
        dataCriacao: new Date().toISOString(),
        itemData: selectedItem,
        tableItems: tableItems.filter(item => item !== null),
        embalagemItems: embalagemItems.filter(item => item !== null)
      };
      
      fichas.push(novaFicha);
      localStorage.setItem('fichasTecnicas', JSON.stringify(fichas));
      
      setSaveMessage({ type: 'success', text: 'Ficha técnica salva com sucesso!' });
      setTimeout(() => setSaveMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      console.error('Erro ao salvar ficha:', error);
      setSaveMessage({ type: 'error', text: 'Erro ao salvar ficha técnica.' });
      setTimeout(() => setSaveMessage({ type: '', text: '' }), 3000);
    }
  };

  const custoProducao = parseFloat(selectedItem?.custoUnitario) || 0;

  // Renderizar linha da tabela
  const renderTableRow = (index, section) => {
    const item = section === 'main' ? tableItems[index] : embalagemItems[index];
    const isSearching = searchingRow === index && searchingSection === section;

    if (isSearching) {
      return (
        <div className="grid grid-cols-[80px_1fr_80px_80px] border-b border-blue-500 bg-[#0A1929] relative">
          <div className="p-1.5 text-xs border-r border-blue-500">
            <input
              type="text"
              value={rowSearchTerm}
              onChange={(e) => handleRowSearchChange(e.target.value)}
              placeholder="Código ou nome..."
              className="w-full bg-gray-700 text-white px-1 py-0.5 text-xs rounded"
              autoFocus
            />
          </div>
          <div className="p-1.5 text-xs border-r border-blue-500 relative">
            {rowFilteredItems.length > 0 && (
              <div className="absolute z-50 top-full left-0 w-full bg-gray-800 border border-gray-600 rounded shadow-lg max-h-40 overflow-y-auto">
                {rowFilteredItems.map(filteredItem => (
                  <div
                    key={filteredItem.id}
                    onClick={() => handleRowItemSelect(filteredItem, index, section)}
                    className="px-2 py-1 hover:bg-gray-700 cursor-pointer text-white text-xs border-b border-gray-700 last:border-b-0"
                  >
                    {filteredItem.codigo} - {filteredItem.descricao}
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => {
                setSearchingRow(null);
                setSearchingSection(null);
                setRowSearchTerm('');
              }}
              className="text-red-400 hover:text-red-300 text-xs"
            >
              Cancelar
            </button>
          </div>
          <div className="p-1.5 text-xs border-r border-blue-500">&nbsp;</div>
          <div className="p-1.5 text-xs">&nbsp;</div>
        </div>
      );
    }

    if (item) {
      return (
        <div className="grid grid-cols-[80px_1fr_80px_80px] border-b border-blue-500 bg-[#0A1929] group">
          <div className="text-gray-400 p-1.5 text-xs border-r border-blue-500 flex items-center justify-between">
            <span>{item.codigo}</span>
            <button
              onClick={() => handleRemoveItem(index, section)}
              className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
          <div className={`${getItemColor(item.tipo)} p-1.5 text-xs font-bold border-r border-blue-500`}>
            {item.descricao}
          </div>
          <div className="text-white p-1.5 text-xs text-right border-r border-blue-500">
            <input
              type="number"
              value={item.quantidade}
              onChange={(e) => handleQuantityChange(index, section, e.target.value)}
              className="w-full bg-transparent text-right outline-none"
              step="0.01"
            />
          </div>
          <div className={`${getItemColor(item.tipo)} p-1.5 text-xs text-right`}>
            {item.total.toFixed(2)}
          </div>
        </div>
      );
    }

    return (
      <div 
        className="grid grid-cols-[80px_1fr_80px_80px] border-b border-blue-500 bg-[#0A1929] cursor-pointer hover:bg-gray-800 transition-colors"
        onClick={() => handleRowSearchOpen(index, section)}
      >
        <div className="p-1.5 text-xs border-r border-blue-500 text-gray-600 hover:text-gray-400">
          <Plus className="w-3 h-3 inline" />
        </div>
        <div className="p-1.5 text-xs border-r border-blue-500">&nbsp;</div>
        <div className="p-1.5 text-xs border-r border-blue-500">&nbsp;</div>
        <div className="p-1.5 text-xs">&nbsp;</div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-black">
      <Sidebar />
      
      <div className="flex-1 p-4 overflow-auto">
        {/* Header com Botão Salvar */}
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-xl font-bold text-blue-400">FICHA TÉCNICA DE DESEMPENHO DO PRODUTO</h1>
            <div className="flex gap-3 mt-2">
              <div className="relative">
                <div className="flex items-center gap-2 px-3 py-1 bg-gray-800 border border-gray-600 rounded text-white text-sm">
                  <Search className="w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={handleSearchChange}
                    onFocus={() => searchTerm.length >= 1 && setShowDropdown(true)}
                    placeholder="Pesquisar produto (mín. 3 caracteres)..."
                    className="bg-transparent outline-none flex-1 min-w-[300px]"
                  />
                </div>
                
                {showDropdown && filteredItems.length > 0 && (
                  <div className="absolute z-50 mt-1 w-full bg-gray-800 border border-gray-600 rounded shadow-lg max-h-60 overflow-y-auto">
                    {filteredItems.map(item => (
                      <div
                        key={item.id}
                        onClick={() => handleItemSelect(item)}
                        className="px-3 py-2 hover:bg-gray-700 cursor-pointer text-white text-sm border-b border-gray-700 last:border-b-0"
                      >
                        [{item.tipo}] {item.codigo} - {item.descricao}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <select
                value={tipoFicha}
                onChange={(e) => setTipoFicha(e.target.value)}
                className="px-3 py-1 bg-gray-800 border border-gray-600 rounded text-white text-sm"
              >
                <option value="Produto">Produto</option>
                <option value="Fabricação">Fabricação</option>
                <option value="Beneficiamento">Beneficiamento</option>
              </select>
            </div>
          </div>
          
          <button
            onClick={() => setModalOpen(true)}
            className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-all flex items-center gap-2"
          >
            <Save className="w-5 h-5" />
            Salvar Ficha Técnica
          </button>
        </div>

        {/* Mensagem de sucesso/erro */}
        {saveMessage.text && (
          <div className={`mb-4 p-3 rounded ${
            saveMessage.type === 'success' ? 'bg-green-600/20 border border-green-600 text-green-400' : 'bg-red-600/20 border border-red-600 text-red-400'
          }`}>
            {saveMessage.text}
          </div>
        )}

        {/* Layout Principal */}
        <div className="flex gap-3">
          {/* Coluna Esquerda - Tabela Detalhada */}
          <div className="w-[420px] flex-shrink-0">
            {/* Tabela Principal com Header "000 | NOME DO PRODUTO" */}
            <div className="bg-gray-900 border-2 border-blue-500 rounded overflow-hidden">
              {/* Header Duplo */}
              <div className="grid grid-cols-[80px_1fr] border-b-2 border-blue-500">
                <div className="bg-gray-700 text-white p-2 text-center font-bold text-sm border-r-2 border-blue-500">
                  {selectedItem?.codigo || '000'}
                </div>
                <div className="bg-gray-600 text-white p-2 text-center font-bold text-sm">
                  {selectedItem?.descricao || 'NOME DO PRODUTO'}
                </div>
              </div>

              {/* Sub-header: CÓDIGO | ITEM | Qtd | R$ */}
              <div className="grid grid-cols-[80px_1fr_80px_80px] border-b border-blue-500 bg-gray-700">
                <div className="text-blue-400 p-1.5 text-xs font-bold border-r border-blue-500">CÓDIGO</div>
                <div className="text-blue-400 p-1.5 text-xs font-bold border-r border-blue-500">ITEM</div>
                <div className="text-blue-400 p-1.5 text-xs font-bold text-center border-r border-blue-500">Qtd</div>
                <div className="text-blue-400 p-1.5 text-xs font-bold text-center">R$</div>
              </div>

              {/* Linhas editáveis (10 linhas) */}
              {[...Array(10)].map((_, i) => (
                <React.Fragment key={i}>
                  {renderTableRow(i, 'main')}
                </React.Fragment>
              ))}

              {/* Seção EMBALAGEM */}
              <div className="bg-blue-700 text-white p-2 text-center font-bold text-sm border-y-2 border-blue-500">
                EMBALAGEM
              </div>

              {/* Linhas vazias da embalagem (4 linhas) */}
              {[...Array(4)].map((_, i) => (
                <React.Fragment key={i}>
                  {renderTableRow(i, 'embalagem')}
                </React.Fragment>
              ))}

              {/* Custo da Matéria-Prima */}
              <div className="grid grid-cols-[1fr_80px_80px] border-b-2 border-blue-500 bg-gray-700">
                <div className="text-yellow-400 p-2 text-xs font-bold border-r border-blue-500">Custo da Matéria-Prima</div>
                <div className="text-white p-2 text-xs text-right border-r border-blue-500">
                  {[...tableItems, ...embalagemItems]
                    .filter(item => item !== null && item !== undefined)
                    .reduce((sum, item) => sum + (item.total || 0), 0)
                    .toFixed(2)}
                </div>
                <div className="text-yellow-400 p-2 text-xs text-right">
                  {[...tableItems, ...embalagemItems]
                    .filter(item => item !== null && item !== undefined)
                    .reduce((sum, item) => sum + (item.total || 0), 0)
                    .toFixed(2)}
                </div>
              </div>

              {/* Linhas KG e UND */}
              <div className="grid grid-cols-[80px_1fr_80px_80px] border-b border-blue-500 bg-gray-700">
                <div className="text-gray-400 p-1.5 text-xs border-r border-blue-500">KG</div>
                <div className="text-blue-400 p-1.5 text-xs font-bold border-r border-blue-500">NOME DO PRODUTO</div>
                <div className="text-white p-1.5 text-xs text-right border-r border-blue-500">0,00</div>
                <div className="text-gray-400 p-1.5 text-xs text-right">0,00</div>
              </div>

              <div className="grid grid-cols-[80px_1fr_80px_80px] border-b-2 border-blue-500 bg-gray-700">
                <div className="text-gray-400 p-1.5 text-xs border-r border-blue-500">UND</div>
                <div className="p-1.5 text-xs border-r border-blue-500"></div>
                <div className="text-white p-1.5 text-xs text-right border-r border-blue-500">0,00</div>
                <div className="text-gray-400 p-1.5 text-xs text-right">0,00</div>
              </div>

              {/* Seção de Custos */}
              <div className="bg-gray-700">
                <div className="grid grid-cols-[1fr_80px_80px] border-b border-blue-500">
                  <div className="text-white p-2 text-xs font-bold border-r border-blue-500">CUSTO DE PRODUÇÃO</div>
                  <div className="text-white p-2 text-xs text-right border-r border-blue-500">0,00%</div>
                  <div className="text-gray-400 p-2 text-xs text-right">0,00</div>
                </div>

                <div className="grid grid-cols-[1fr_80px_80px] border-b border-blue-500">
                  <div className="text-white p-2 text-xs font-bold border-r border-blue-500">IMPOSTOS</div>
                  <div className="text-white p-2 text-xs text-right border-r border-blue-500">0,00%</div>
                  <div className="text-gray-400 p-2 text-xs text-right">0,00</div>
                </div>

                <div className="grid grid-cols-[1fr_80px_80px] border-b border-blue-500">
                  <div className="text-white p-2 text-xs font-bold border-r border-blue-500">PESSOAL</div>
                  <div className="text-white p-2 text-xs text-right border-r border-blue-500">0,00%</div>
                  <div className="text-gray-400 p-2 text-xs text-right">0,00</div>
                </div>

                <div className="grid grid-cols-[1fr_80px_80px] border-b border-blue-500">
                  <div className="text-white p-2 text-xs font-bold border-r border-blue-500">CUSTOS OPERACIONAIS</div>
                  <div className="text-white p-2 text-xs text-right border-r border-blue-500">0,00%</div>
                  <div className="text-gray-400 p-2 text-xs text-right">0,00</div>
                </div>

                <div className="grid grid-cols-[1fr_80px_80px] border-b border-blue-500">
                  <div className="text-white p-2 text-xs font-bold border-r border-blue-500">DESPESAS</div>
                  <div className="text-white p-2 text-xs text-right border-r border-blue-500">0,00%</div>
                  <div className="text-gray-400 p-2 text-xs text-right">0,00</div>
                </div>

                <div className="grid grid-cols-[1fr_80px_80px] border-b-2 border-blue-500">
                  <div className="text-white p-2 text-xs font-bold border-r border-blue-500">MARGEM DE LUCRO</div>
                  <div className="text-white p-2 text-xs text-right border-r border-blue-500">0,00%</div>
                  <div className="text-gray-400 p-2 text-xs text-right">0,00</div>
                </div>
              </div>

              {/* Footer PRECIFICADO */}
              <div className="grid grid-cols-[1fr_80px_100px] bg-blue-600">
                <div className="text-white p-2 text-sm font-bold border-r-2 border-blue-500">PRECIFICADO</div>
                <div className="text-white p-2 text-sm font-bold text-center border-r-2 border-blue-500">100%</div>
                <div className="text-white p-2 text-sm font-bold text-right">R$ 0,00</div>
              </div>
            </div>
          </div>

          {/* Coluna Direita - Cards de Precificação */}
          <div className="flex-1">
            <div className="grid grid-cols-3 gap-3 mb-3">
              {/* Card CARDÁPIO */}
              <div className="bg-gray-900 border-2 border-orange-600 rounded overflow-hidden">
                <div className="bg-orange-600 text-white p-2 text-center font-bold text-sm">
                  CARDÁPIO
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTO DE PRODUÇÃO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">IMPOSTOS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">PESSOAL</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTOS OPERACIONAIS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">DESPESAS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs border-t border-gray-700 pt-1.5">
                    <span className="text-gray-400">MARGEM DE LUCRO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-green-400">R$ 0,00</span>
                  </div>
                </div>
                <div className="bg-green-500 text-black p-2 text-center">
                  <div className="text-xs font-bold">FATURAMENTO</div>
                  <div className="text-lg font-bold">R$ 0,00</div>
                </div>
              </div>

              {/* Repetir para outros cards... (PROMOCIONAL, PREÇO-C, PREÇO-D) */}
              {/* Card PROMOCIONAL */}
              <div className="bg-gray-900 border-2 border-orange-600 rounded overflow-hidden">
                <div className="bg-orange-600 text-white p-2 text-center font-bold text-sm">
                  PROMOCIONAL
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTO DE PRODUÇÃO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">IMPOSTOS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">PESSOAL</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTOS OPERACIONAIS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">DESPESAS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs border-t border-gray-700 pt-1.5">
                    <span className="text-gray-400">MARGEM DE LUCRO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-green-400">R$ 0,00</span>
                  </div>
                </div>
                <div className="bg-green-500 text-black p-2 text-center">
                  <div className="text-xs font-bold">FATURAMENTO</div>
                  <div className="text-lg font-bold">R$ 0,00</div>
                </div>
              </div>

              {/* Card PREÇO - C */}
              <div className="bg-gray-900 border-2 border-orange-600 rounded overflow-hidden">
                <div className="bg-orange-600 text-white p-2 text-center font-bold text-sm">
                  PREÇO - C
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTO DE PRODUÇÃO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">IMPOSTOS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">PESSOAL</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTOS OPERACIONAIS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">DESPESAS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs border-t border-gray-700 pt-1.5">
                    <span className="text-gray-400">MARGEM DE LUCRO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-green-400">R$ 0,00</span>
                  </div>
                </div>
                <div className="bg-green-500 text-black p-2 text-center">
                  <div className="text-xs font-bold">FATURAMENTO</div>
                  <div className="text-lg font-bold">R$ 0,00</div>
                </div>
              </div>
            </div>

            {/* Segunda linha de cards */}
            <div className="grid grid-cols-3 gap-3">
              {/* Card CARDÁPIO (segunda linha) */}
              <div className="bg-gray-900 border-2 border-orange-600 rounded overflow-hidden">
                <div className="bg-orange-600 text-white p-2 text-center font-bold text-sm">
                  CARDÁPIO
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTO DE PRODUÇÃO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">IMPOSTOS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">PESSOAL</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTOS OPERACIONAIS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">DESPESAS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs border-t border-gray-700 pt-1.5">
                    <span className="text-gray-400">MARGEM DE LUCRO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-green-400">R$ 0,00</span>
                  </div>
                </div>
                <div className="bg-blue-600 text-white p-2 text-center">
                  <div className="text-xs font-bold">APLICADO</div>
                  <div className="text-sm">100%</div>
                  <div className="text-lg font-bold">R$ 0,00</div>
                </div>
              </div>

              {/* Card PROMOCIONAL (segunda linha) */}
              <div className="bg-gray-900 border-2 border-orange-600 rounded overflow-hidden">
                <div className="bg-orange-600 text-white p-2 text-center font-bold text-sm">
                  PROMOCIONAL
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTO DE PRODUÇÃO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">IMPOSTOS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">PESSOAL</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTOS OPERACIONAIS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">DESPESAS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs border-t border-gray-700 pt-1.5">
                    <span className="text-gray-400">MARGEM DE LUCRO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-green-400">R$ 0,00</span>
                  </div>
                </div>
                <div className="bg-blue-600 text-white p-2 text-center">
                  <div className="text-xs font-bold">APLICADO</div>
                  <div className="text-sm">100%</div>
                  <div className="text-lg font-bold">R$ 0,00</div>
                </div>
              </div>

              {/* Card PREÇO - D */}
              <div className="bg-gray-900 border-2 border-orange-600 rounded overflow-hidden">
                <div className="bg-orange-600 text-white p-2 text-center font-bold text-sm">
                  PREÇO - D
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTO DE PRODUÇÃO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">IMPOSTOS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">PESSOAL</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">CUSTOS OPERACIONAIS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">DESPESAS</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-red-400">0,00</span>
                  </div>
                  <div className="flex justify-between text-xs border-t border-gray-700 pt-1.5">
                    <span className="text-gray-400">MARGEM DE LUCRO</span>
                    <span className="text-white">0,00%</span>
                    <span className="text-green-400">R$ 0,00</span>
                  </div>
                </div>
                <div className="bg-blue-600 text-white p-2 text-center">
                  <div className="text-xs font-bold">APLICADO</div>
                  <div className="text-sm">100%</div>
                  <div className="text-lg font-bold">R$ 0,00</div>
                </div>
              </div>
            </div>

            {/* Cards de resumo final */}
            <div className="grid grid-cols-4 gap-3 mt-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-gray-900 border-2 border-green-500 rounded p-3 text-center">
                  <div className="text-xs text-gray-400 mb-1">FATURAMENTO</div>
                  <div className="text-xl font-bold text-white mb-2">0,00</div>
                  <div className="text-xs text-gray-400 mb-1">LUCRO</div>
                  <div className="text-lg font-bold text-green-400">R$ 0,00</div>
                  <div className="text-sm text-green-400">0,0%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Salvar Ficha */}
      {modalOpen && (
        <ModalSalvarFicha
          onClose={() => setModalOpen(false)}
          onSave={handleSaveFicha}
        />
      )}
    </div>
  );
}

