import React from 'react';

export default function InventoryHistory({ product, api, onClose }) {
  const [logs, setLogs] = React.useState([]);
  React.useEffect(()=>{
    if(!product) return setLogs([]);
    (async ()=>{
      try {
        const res = await api.get('/products/' + product.id + '/history');
        setLogs(res.data);
      } catch(e){ console.error(e); }
    })();
  }, [product]);

  if(!product) return null;
  return (
    <div className="sidebar">
      <h3>History for: {product.name}</h3>
      <button onClick={onClose}>Close</button>
      <table style={{width:'100%', marginTop:8}}>
        <thead><tr><th>Date</th><th>Old</th><th>New</th><th>By</th></tr></thead>
        <tbody>
          {logs.map(l=> (
            <tr key={l.id}>
              <td>{new Date(l.timestamp).toLocaleString()}</td>
              <td>{l.old_stock}</td>
              <td>{l.new_stock}</td>
              <td>{l.changed_by}</td>
            </tr>
          ))}
          {logs.length===0 && <tr><td colSpan={4}>No history</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
