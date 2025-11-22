import React from 'react';
import API from './api';
import Header from './components/Header';
import ProductTable from './components/ProductTable';
import InventoryHistory from './components/InventoryHistory';

export default function App(){
  const [products, setProducts] = React.useState([]);
  const [categories, setCategories] = React.useState([]);
  const [selectedProduct, setSelectedProduct] = React.useState(null);

  const fetchAll = async () => {
    try {
      const res = await API.get('/products');
      setProducts(res.data);
      const cats = Array.from(new Set(res.data.map(p=>p.category).filter(Boolean)));
      setCategories(cats);
    } catch(e){ console.error(e); }
  };

  React.useEffect(()=>{ fetchAll(); }, []);

  const handleSearch = async (q) => {
    if(!q) return fetchAll();
    try {
      const res = await API.get('/products/search', { params: { name: q }});
      setProducts(res.data);
    } catch(e){ console.error(e); }
  };

  const handleCategory = async (cat) => {
    if(!cat) return fetchAll();
    try {
      const res = await API.get('/products', { params: { category: cat }});
      setProducts(res.data);
    } catch(e){ console.error(e); }
  };

  const handleImport = async (file) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await API.post('/products/import', fd, { headers: {'Content-Type':'multipart/form-data'} });
    alert(`Import result: added=${res.data.added}, skipped=${res.data.skipped}`);
    fetchAll();
  };

  const handleExport = async () => {
    const res = await API.get('/products/export', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'products_export.csv';
    a.click();
  };

  const handleSave = async (id, update) => {
    try {
      await API.put('/products/' + id, update);
      // optimistic local update
      setProducts(prev => prev.map(p => p.id === id ? { ...p, ...update } : p));
    } catch(e){
      alert('Save failed: ' + (e.response?.data?.error || e.message));
      fetchAll();
      throw e;
    }
  };

  const handleDelete = async (id) => {
    // simple delete via DB direct: not implemented server side. We'll emulate by setting stock=0 and status
    if(!confirm('Delete product? (this will set stock to 0 and mark Out of Stock)')) return;
    try {
      await API.put('/products/' + id, { ...(products.find(p=>p.id===id)||{}), stock: 0, status: 'Out of Stock' });
      fetchAll();
    } catch(e){ alert('Delete failed'); }
  };

  return (
    <div className="app">
      <h1>Inventory Management</h1>
      <Header
        categories={categories}
        onSearch={handleSearch}
        onCategoryChange={handleCategory}
        onImport={handleImport}
        onExport={handleExport}
      />
      <ProductTable
        products={products}
        onSave={handleSave}
        onDelete={handleDelete}
        onSelect={p => setSelectedProduct(p)}
      />
      <InventoryHistory product={selectedProduct} api={API} onClose={()=>setSelectedProduct(null)} />
    </div>
  );
}
