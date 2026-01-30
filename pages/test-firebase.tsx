import { useEffect, useState } from 'react';
import { ref, set, onValue } from 'firebase/database';
import { database } from '@/lib/firebase';

export default function TestFirebase() {
  const [status, setStatus] = useState('Testing...');
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const testFirebase = async () => {
      try {
        const testRef = ref(database, 'test/connection');
        
        // Try to write
        await set(testRef, {
          timestamp: Date.now(),
          message: 'Test connection'
        });
        setStatus('✅ Write successful');

        // Try to read
        onValue(testRef, (snapshot) => {
          setData(snapshot.val());
          setStatus('✅ Read successful');
        });
      } catch (error: any) {
        setStatus(`❌ Error: ${error.message}`);
        console.error('Firebase test error:', error);
      }
    };

    testFirebase();
  }, []);

  return (
    <div className="min-h-screen bg-ios-background p-8">
      <div className="ios-card p-8 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Firebase Connection Test</h1>
        <div className="space-y-4">
          <div>
            <strong>Status:</strong> {status}
          </div>
          {data && (
            <div>
              <strong>Data:</strong>
              <pre className="bg-ios-background p-4 rounded-ios mt-2 text-xs overflow-auto">
                {JSON.stringify(data, null, 2)}
              </pre>
            </div>
          )}
        </div>
        <a href="/" className="ios-button-primary inline-block mt-6">
          Back to Home
        </a>
      </div>
    </div>
  );
}
