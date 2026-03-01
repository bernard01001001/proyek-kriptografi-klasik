import React, { useState } from 'react';
import { Lock, Unlock, KeyRound, ShieldCheck, AlertCircle, ArrowRightLeft } from 'lucide-react';

// --- KOMPONEN GAYA JOKO UI (Tailwind CSS) ---
const Card = ({ children, className = '' }) => (
  <div className={`bg-white border border-gray-200 rounded-xl shadow-sm ${className}`}>
    {children}
  </div>
);

const Label = ({ children }) => (
  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
    {children}
  </label>
);

const Input = ({ className = '', ...props }) => (
  <input
    className={`flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:opacity-50 ${className}`}
    {...props}
  />
);

const Select = ({ className = '', children, ...props }) => (
  <select
    className={`flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${className}`}
    {...props}
  >
    {children}
  </select>
);

const Button = ({ children, variant = 'primary', className = '', ...props }) => {
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500',
    secondary: 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-indigo-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
  };
  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

// --- LOGIKA UTAMA APLIKASI ---
export default function App() {
  const [cipher, setCipher] = useState('vigenere');
  const [text, setText] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  
  // State Kunci
  const [keys, setKeys] = useState({
    vigenere: 'RAHASIA',
    affineA: '5',
    affineB: '8',
    playfair: 'KUNCI',
    hill: [6, 24, 1,
       13, 16, 10,
       20, 17, 15],
    enigmaRotors: ['I', 'II', 'III'],
    enigmaPos: ['A', 'A', 'A']
  });

  // --- HELPER KRIPTOGRAFI ---
  const mod = (n, m) => ((n % m) + m) % m;
  const modInverse = (a, m) => {
    a = mod(a, m);
    for (let x = 1; x < m; x++) if (mod(a * x, m) === 1) return x;
    return -1;
  };
  const cleanText = (t) => t.toUpperCase().replace(/[^A-Z]/g, '');

  // 1. Vigenere
  const vigenere = (input, mode) => {
    const t = cleanText(input);
    const k = cleanText(keys.vigenere);
    if (!k) throw new Error("Kunci Vigenere tidak boleh kosong.");
    let out = '';
    for (let i = 0, j = 0; i < t.length; i++) {
      let p = t.charCodeAt(i) - 65;
      let keyChar = k.charCodeAt(j % k.length) - 65;
      let c = mode === 'encrypt' ? mod(p + keyChar, 26) : mod(p - keyChar, 26);
      out += String.fromCharCode(c + 65);
      j++;
    }
    return out;
  };

  // 2. Affine
  const affine = (input, mode) => {
    const t = cleanText(input);
    const a = parseInt(keys.affineA);
    const b = parseInt(keys.affineB);
    let a_inv = modInverse(a, 26);
    if (a_inv === -1) throw new Error("Nilai 'A' harus koprima dengan 26 (contoh valid: 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25).");
    let out = '';
    for (let i = 0; i < t.length; i++) {
      let charCode = t.charCodeAt(i) - 65;
      if (mode === 'encrypt') {
        out += String.fromCharCode(mod(a * charCode + b, 26) + 65);
      } else {
        out += String.fromCharCode(mod(a_inv * (charCode - b), 26) + 65);
      }
    }
    return out;
  };

  // 3. Playfair
  const playfair = (input, mode) => {
    let t = cleanText(input).replace(/J/g, 'I');
    let k = cleanText(keys.playfair).replace(/J/g, 'I');
    if (!k) throw new Error("Kunci Playfair tidak boleh kosong.");
    
    let matrix = [];
    let used = new Set();
    for (let char of k + "ABCDEFGHIKLMNOPQRSTUVWXYZ") {
      if (!used.has(char)) { matrix.push(char); used.add(char); }
    }

    let pairs = [];
    for (let i = 0; i < t.length; i++) {
      let c1 = t[i];
      let c2 = t[i + 1];
      if (c1 === c2 && mode === 'encrypt') {
        pairs.push([c1, 'X']);
      } else {
        if (c2) { pairs.push([c1, c2]); i++; } 
        else { pairs.push([c1, 'X']); }
      }
    }

    const getPos = (char) => [Math.floor(matrix.indexOf(char) / 5), matrix.indexOf(char) % 5];
    let out = '';

    for (let [c1, c2] of pairs) {
      let [r1, col1] = getPos(c1);
      let [r2, col2] = getPos(c2);
      if (r1 === r2) {
        let shift = mode === 'encrypt' ? 1 : -1;
        out += matrix[r1 * 5 + mod(col1 + shift, 5)] + matrix[r2 * 5 + mod(col2 + shift, 5)];
      } else if (col1 === col2) {
        let shift = mode === 'encrypt' ? 1 : -1;
        out += matrix[mod(r1 + shift, 5) * 5 + col1] + matrix[mod(r2 + shift, 5) * 5 + col2];
      } else {
        out += matrix[r1 * 5 + col2] + matrix[r2 * 5 + col1];
      }
    }
    return out;
  };

  // 4. Hill Cipher 3x3
const hill = (input, mode) => {
  let t = cleanText(input);
  while (t.length % 3 !== 0) t += 'X';

  let m = keys.hill.map(Number);

  // Bentuk matriks 3x3
  let M = [
    [m[0], m[1], m[2]],
    [m[3], m[4], m[5]],
    [m[6], m[7], m[8]]
  ];

  // Determinan 3x3
  let det =
    M[0][0] * (M[1][1]*M[2][2] - M[1][2]*M[2][1]) -
    M[0][1] * (M[1][0]*M[2][2] - M[1][2]*M[2][0]) +
    M[0][2] * (M[1][0]*M[2][1] - M[1][1]*M[2][0]);

  det = mod(det, 26);
  let detInv = modInverse(det, 26);

  if (detInv === -1)
    throw new Error("Matriks Hill tidak memiliki invers modulo 26.");

  // Jika decrypt → hitung adjugate * detInv
  if (mode === 'decrypt') {
    let adj = [
      [
        (M[1][1]*M[2][2] - M[1][2]*M[2][1]),
        -(M[0][1]*M[2][2] - M[0][2]*M[2][1]),
        (M[0][1]*M[1][2] - M[0][2]*M[1][1])
      ],
      [
        -(M[1][0]*M[2][2] - M[1][2]*M[2][0]),
        (M[0][0]*M[2][2] - M[0][2]*M[2][0]),
        -(M[0][0]*M[1][2] - M[0][2]*M[1][0])
      ],
      [
        (M[1][0]*M[2][1] - M[1][1]*M[2][0]),
        -(M[0][0]*M[2][1] - M[0][1]*M[2][0]),
        (M[0][0]*M[1][1] - M[0][1]*M[1][0])
      ]
    ];

    // Transpose adjugate
    adj = adj[0].map((_, colIndex) => adj.map(row => row[colIndex]));

    M = adj.map(row =>
      row.map(val => mod(val * detInv, 26))
    );
  }

  let out = '';

  for (let i = 0; i < t.length; i += 3) {
    let p = [
      t.charCodeAt(i) - 65,
      t.charCodeAt(i+1) - 65,
      t.charCodeAt(i+2) - 65
    ];

    let c = [
      mod(M[0][0]*p[0] + M[0][1]*p[1] + M[0][2]*p[2], 26),
      mod(M[1][0]*p[0] + M[1][1]*p[1] + M[1][2]*p[2], 26),
      mod(M[2][0]*p[0] + M[2][1]*p[1] + M[2][2]*p[2], 26)
    ];

    out += String.fromCharCode(c[0] + 65);
    out += String.fromCharCode(c[1] + 65);
    out += String.fromCharCode(c[2] + 65);
  }

  return out;
};

  // 5. Enigma Cipher
  const enigma = (input) => {
    const R_DATA = {
      'I': { w: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', n: 'Q' },
      'II': { w: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', n: 'E' },
      'III': { w: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', n: 'V' }
    };
    const REFLECTOR_B = 'YRUHQSLDPXNGOKMIEBFZCWVJAT';

    let t = cleanText(input);
    let pos = keys.enigmaPos.map(p => (p.toUpperCase().charCodeAt(0) - 65) || 0);
    let rTypes = keys.enigmaRotors;
    let out = '';

    const forward = (c, rType, pOffset) => {
      let shiftC = mod(c + pOffset, 26);
      let mapped = R_DATA[rType].w.charCodeAt(shiftC) - 65;
      return mod(mapped - pOffset, 26);
    };

    const backward = (c, rType, pOffset) => {
      let shiftC = mod(c + pOffset, 26);
      let targetChar = String.fromCharCode(shiftC + 65);
      let mapped = R_DATA[rType].w.indexOf(targetChar);
      return mod(mapped - pOffset, 26);
    };

    for (let i = 0; i < t.length; i++) {
      let charCode = t.charCodeAt(i) - 65;
      
      let stepMid = pos[1] === (R_DATA[rTypes[1]].n.charCodeAt(0) - 65);
      let stepFast = pos[2] === (R_DATA[rTypes[2]].n.charCodeAt(0) - 65);

      if (stepMid) {
        pos[0] = mod(pos[0] + 1, 26);
        pos[1] = mod(pos[1] + 1, 26);
      } else if (stepFast) {
        pos[1] = mod(pos[1] + 1, 26);
      }
      pos[2] = mod(pos[2] + 1, 26);

      let c = charCode;
      c = forward(c, rTypes[2], pos[2]);
      c = forward(c, rTypes[1], pos[1]);
      c = forward(c, rTypes[0], pos[0]);

      c = REFLECTOR_B.charCodeAt(c) - 65;

      c = backward(c, rTypes[0], pos[0]);
      c = backward(c, rTypes[1], pos[1]);
      c = backward(c, rTypes[2], pos[2]);

      out += String.fromCharCode(c + 65);
    }
    return out;
  };

  // --- HANDLER ---
  const handleProcess = (mode) => {
    setError('');
    setResult('');
    if (!text) {
      setError('Masukkan teks terlebih dahulu.');
      return;
    }
    try {
      let res = '';
      switch (cipher) {
        case 'vigenere': res = vigenere(text, mode); break;
        case 'affine': res = affine(text, mode); break;
        case 'playfair': res = playfair(text, mode); break;
        case 'hill': res = hill(text, mode); break;
        case 'enigma': res = enigma(text); break; // Enigma symetris
        default: break;
      }
      setResult(res);
    } catch (err) {
      setError(err.message);
    }
  };

  const renderKeyInputs = () => {
    switch (cipher) {
      case 'vigenere':
      case 'playfair':
        return (
          <div>
            <Label>Kunci (Kata/Huruf)</Label>
            <Input 
              value={keys[cipher]} 
              onChange={(e) => setKeys({...keys, [cipher]: e.target.value.toUpperCase()})}
              placeholder="Contoh: RAHASIA"
            />
          </div>
        );
      case 'affine':
        return (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Nilai A (Multiplier)</Label>
              <Input 
                type="number" value={keys.affineA} 
                onChange={(e) => setKeys({...keys, affineA: e.target.value})}
              />
            </div>
            <div>
              <Label>Nilai B (Shift)</Label>
              <Input 
                type="number" value={keys.affineB} 
                onChange={(e) => setKeys({...keys, affineB: e.target.value})}
              />
            </div>
          </div>
        );
      case 'hill':
        return (
            <div>
            <Label>Matriks Kunci (3x3)</Label>
            <div className="grid grid-cols-3 gap-2 mt-2 w-60">
                {keys.hill.map((val, idx) => (
                <Input
                    key={idx}
                    type="number"
                    value={val}
                    onChange={(e) => {
                    const newHill = [...keys.hill];
                    newHill[idx] = parseInt(e.target.value) || 0;
                    setKeys({ ...keys, hill: newHill });
                    }}
                    className="text-center"
                />
                ))}
            </div>
            </div>
        );
      case 'enigma':
        return (
          <div className="space-y-4">
            <div>
              <Label>Pengaturan Rotor (Kiri - Tengah - Kanan)</Label>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map(idx => (
                  <Select
                    key={`rotor-${idx}`}
                    value={keys.enigmaRotors[idx]}
                    onChange={(e) => {
                      const newRotors = [...keys.enigmaRotors];
                      newRotors[idx] = e.target.value;
                      setKeys({...keys, enigmaRotors: newRotors});
                    }}
                  >
                    <option value="I">Rotor I</option>
                    <option value="II">Rotor II</option>
                    <option value="III">Rotor III</option>
                  </Select>
                ))}
              </div>
            </div>
            <div>
              <Label>Posisi Awal Rotor (Kiri - Tengah - Kanan)</Label>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map(idx => (
                  <Input
                    key={`pos-${idx}`}
                    maxLength="1"
                    className="text-center uppercase"
                    value={keys.enigmaPos[idx]}
                    onChange={(e) => {
                      const newPos = [...keys.enigmaPos];
                      newPos[idx] = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
                      setKeys({...keys, enigmaPos: newPos});
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        );
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans text-gray-900">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col items-center justify-center text-center space-y-2 mb-8">
          <div className="h-12 w-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mb-2">
            <ShieldCheck size={28} />
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900">
            Kriptografi <span className="text-indigo-600">Klasik</span>
          </h1>
          <p className="text-gray-500 max-w-lg">
            Kalkulator enkripsi dan dekripsi interaktif bergaya modern. Mengamankan teks Anda dengan algoritma klasik.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Inputs */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="p-5 md:p-6">
              <h2 className="text-lg font-bold border-b border-gray-100 pb-3 mb-4 flex items-center gap-2">
                <ArrowRightLeft size={18} className="text-gray-400"/> Pengaturan Algoritma
              </h2>
              
              <div className="space-y-5">
                <div>
                  <Label>Pilih Cipher</Label>
                  <Select value={cipher} onChange={(e) => setCipher(e.target.value)}>
                    <option value="vigenere">Vigenere Cipher</option>
                    <option value="affine">Affine Cipher</option>
                    <option value="playfair">Playfair Cipher</option>
                    <option value="hill">Hill Cipher</option>
                    <option value="enigma">Enigma Machine (M3)</option>
                  </Select>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  {renderKeyInputs()}
                </div>
              </div>
            </Card>

            <Card className="p-5 md:p-6">
              <h2 className="text-lg font-bold border-b border-gray-100 pb-3 mb-4">Input Pesan</h2>
              <textarea
                className="w-full h-32 rounded-lg border border-gray-300 bg-white p-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                placeholder="Masukkan pesan rahasia di sini..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <div className="flex flex-col sm:flex-row gap-3 mt-4">
                <Button className="flex-1 gap-2" onClick={() => handleProcess('encrypt')}>
                  <Lock size={16} /> Enkripsi Pesan
                </Button>
                {cipher !== 'enigma' && (
                  <Button variant="secondary" className="flex-1 gap-2" onClick={() => handleProcess('decrypt')}>
                    <Unlock size={16} /> Dekripsi Pesan
                  </Button>
                )}
                {cipher === 'enigma' && (
                  <p className="text-xs text-gray-500 flex-1 flex items-center italic">
                    *Enigma bersifat simetris (Enkripsi = Dekripsi).
                  </p>
                )}
              </div>
            </Card>
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-5 md:p-6 bg-indigo-50/50 border-indigo-100 h-full flex flex-col">
              <h2 className="text-lg font-bold text-indigo-900 border-b border-indigo-100 pb-3 mb-4 flex items-center gap-2">
                <KeyRound size={18} /> Hasil Proses
              </h2>
              
              {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg border border-red-200 flex gap-3 text-sm items-start">
                  <AlertCircle size={18} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex-1">
                {result ? (
                  <div className="p-4 bg-white rounded-lg border border-indigo-100 shadow-sm min-h-[150px] break-all">
                    <p className="font-mono text-gray-800 text-lg leading-relaxed">{result}</p>
                  </div>
                ) : (
                  <div className="h-full min-h-[150px] flex items-center justify-center border-2 border-dashed border-indigo-200 rounded-lg bg-indigo-50/50">
                    <p className="text-indigo-300 text-sm font-medium">Hasil akan muncul di sini</p>
                  </div>
                )}
              </div>
            </Card>
          </div>

        </div>
      </div>
    </div>
  );
}