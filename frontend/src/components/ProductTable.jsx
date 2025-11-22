import React from 'react';
import ProductRow from './ProductRow';

export default function ProductTable({ products, onSave, onDelete, onSelect }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Image</th><th>Name</th><th>Unit</th><th>Category</th><th>Brand</th><th>Stock</th><th>Status</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {products.map(p => (
          <ProductRow key={p.id} product={p} onSave={onSave} onDelete={onDelete} onSelect={onSelect} />
        ))}
        {products.length === 0 && <tr><td colSpan={8} style={{textAlign:'center',padding:'20px'}}>No products</td></tr>}
      </tbody>
    </table>
  );
}
