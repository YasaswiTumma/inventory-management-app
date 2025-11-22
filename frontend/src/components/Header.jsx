import React from 'react';

export default function Header({ onSearch, categories, onCategoryChange, onImport, onExport }) {
  const fileRef = React.useRef();
  return (
    <div className="header">
      <div className="left">
        <input placeholder="Search products..." onChange={e=>onSearch(e.target.value)} />
        <select onChange={e=>onCategoryChange(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c=> <option key={c} value={c}>{c}</option>)}
        </select>
        <button onClick={()=>{}}>Add New Product</button>
      </div>
      <div className="right">
        <input ref={fileRef} type="file" accept=".csv" style={{display:'none'}} onChange={e=>{ if(e.target.files[0]) onImport(e.target.files[0]); e.target.value=''; }} />
        <button onClick={()=>fileRef.current.click()}>Import</button>
        <button onClick={onExport}>Export</button>
      </div>
    </div>
  );
}
