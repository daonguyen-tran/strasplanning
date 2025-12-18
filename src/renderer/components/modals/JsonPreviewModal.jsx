import React from 'react';

/**
 * Modal component for displaying JSON data with import functionality.
 */
export function JsonPreviewModal({ data, onClose, onImport, isLoading }) {
    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1004
        }}>
            <div style={{
                background: '#fff',
                padding: '24px',
                borderRadius: '8px',
                maxWidth: '600px',
                maxHeight: '80vh',
                overflow: 'auto',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
            }}>
                <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Sample JSON Preview</h3>
                <pre style={{
                    background: '#f5f5f5',
                    padding: '12px',
                    borderRadius: '4px',
                    overflow: 'auto',
                    maxHeight: '400px',
                    fontSize: '12px',
                    lineHeight: '1.5'
                }}>
                    {JSON.stringify(data, null, 2)}
                </pre>
                <div style={{
                    marginTop: '20px',
                    display: 'flex',
                    gap: '8px',
                    justifyContent: 'flex-end'
                }}>
                    <button
                        onClick={onClose}
                        style={{
                            padding: '8px 16px',
                            background: '#e0e0e0',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontWeight: 500
                        }}
                    >
                        Close
                    </button>
                    <button
                        onClick={onImport}
                        disabled={isLoading}
                        style={{
                            padding: '8px 16px',
                            background: isLoading ? '#ccc' : '#1976d2',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: isLoading ? 'not-allowed' : 'pointer',
                            fontWeight: 500
                        }}
                    >
                        {isLoading ? 'Importing...' : 'Import into DB'}
                    </button>
                </div>
            </div>
        </div>
    );
}
