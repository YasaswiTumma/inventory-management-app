import React from 'react';

export default function ProductRow({ product, onSave, onDelete, onSelect }) {
  const [editing, setEditing] = React.useState(false);
  const [form, setForm] = React.useState({...product});
  React.useEffect(()=> setForm({...product}), [product]);

  const save = async () => {
    try {
      await onSave(product.id, form);
      setEditing(false);
    } catch(e){ /* handled by parent */ }
  };

  return (
    <tr onDoubleClick={()=> onSelect(product)}>
      <td>{product.image ? <img src={product.image} className="product-img" alt="" /> : '—'}</td>
      <td>{editing ? <input value={form.name||''} onChange={e=>setForm({...form, name:e.target.value})} /> : product.name}</td>
      <td>{editing ? <input value={form.unit||''} onChange={e=>setForm({...form, unit:e.target.value})} /> : product.unit}</td>
      <td>{editing ? <input value={form.category||''} onChange={e=>setForm({...form, category:e.target.value})} /> : product.category}</td>
      <td>{editing ? <input value={form.brand||''} onChange={e=>setForm({...form, brand:e.target.value})} /> : product.brand}</td>
      <td>{editing ? <input type="number" value={form.stock} onChange={e=>setForm({...form, stock: Number(e.target.value)})} /> : product.stock}</td>
      <td><span className={product.stock===0 ? 'status out' : 'status in'}>{product.stock===0 ? 'Out of Stock' : 'In Stock'}</span></td>
      <td>
        {editing ? <>
          <button onClick={save}>Save</button>
          <button onClick={()=>{ setEditing(false); setForm({...product}); }}>Cancel</button>
        </> : <>
          <button onClick={()=> setEditing(true)}>Edit</button>
          <button onClick={()=> onDelete(product.id)}>Delete</button>
        </>}
      </td>
    </tr>
  );
}
