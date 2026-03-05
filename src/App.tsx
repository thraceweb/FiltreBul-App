import { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Search, Filter, ExternalLink, Loader2, AlertCircle } from 'lucide-react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const getManualLinks = (query: string) => [
  { name: 'Ferra Filter', url: `https://www.ferrafilter.com/search_for_original_no.php` },
  { name: 'Fil Filter', url: `https://catalog.filfilter.com.tr/tr/arama/${encodeURIComponent(query)}` },
  { name: 'MANN-FILTER', url: `https://catalog.mann-filter.com/EU/tur/search?keys=${encodeURIComponent(query)}` },
  { name: 'Fleetguard', url: `https://www.fleetguard.com/s/search-results?language=en_US&searchText=${encodeURIComponent(query)}` },
  { name: 'Donaldson', url: `https://shop.donaldson.com/store/tr-tr/search?Ntt=${encodeURIComponent(query)}` },
  { name: 'Hifi Filter', url: `https://catalog.hifi-filter.com/en-GB/search?q=${encodeURIComponent(query)}` },
  { name: 'Mahle', url: `https://web.tecalliance.net/mahle-catalog/tr/search/${encodeURIComponent(query)}` },
  { name: 'Parker', url: `https://crossref.parker.com/us/en/cross-reference?q=${encodeURIComponent(query)}` },
];

export default function App() {
  const [query, setQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setHasSearched(true);
    setLoading(true);
    setError('');
    setResult('');

    try {
      const prompt = `
Sen bir endüstriyel ve otomotiv filtre uzmanısın.
Kullanıcı şu parça numarasını arıyor: "${query.trim()}" (Boşluklu, boşluksuz veya tireli versiyonlarını da göz önünde bulundur, örn: W719/30, W 719/30, W-719-30)

GÖREVİN:
Google Arama aracını kullanarak aşağıdaki sitelerin her birinde bu parça numarasını (veya varyasyonlarını) detaylıca aratmak. Gerekirse her site için ayrı ayrı "site:domain.com parça_no" şeklinde aramalar yapmalısın:
1. site:ferrafilter.com
2. site:catalog.filfilter.com.tr
3. site:catalog.mann-filter.com VEYA site:mann-filter.com
4. site:fleetguard.com VEYA site:cumminsfiltration.com
5. site:shop.donaldson.com
6. site:catalog.hifi-filter.com
7. site:web.tecalliance.net/mahle-catalog VEYA site:mahle-aftermarket.com
8. site:crossref.parker.com VEYA site:ph.parker.com

KURALLAR:
1. SADECE KESİN EŞLEŞEN (exact match) veya formatı biraz farklı olsa da (boşluk/tire farkı) birebir aynı olan sonuçları listele.
2. TÜM katalog sitelerindeki (Ferra, Fil Filter, Mann, Fleetguard, Donaldson, Hifi, Mahle, Parker) sonuçlara eşit derecede ve çok dikkatli bir şekilde odaklan. Hiçbir siteyi atlama ve her birinin sonucunu dikkatlice teyit et.
3. Aranan parçanın "Çapraz Geçiş (Cross-Reference) / Muadil" numaralarını da bul. Bulduğun muadil numaraların doğruluğunu mutlaka teyit et. Teyit işlemi için sadece katalog sitelerini değil, genel Google arama sonuçlarını da kullanarak kıyaslama yap ve doğruluğundan %100 emin olmadığın şüpheli muadilleri kesinlikle listeleme.
4. Sonuçları Markdown formatında, temiz bir tablo olarak sun. Tabloda şu sütunlar olsun: Marka, Bulunan Parça Numarası, Çapraz Geçişler (Teyitli Muadiller), Açıklama, Kaynak Linki.
5. Eğer hiçbir sitede kesin eşleşme bulamazsan, "Kesin eşleşen bir sonuç bulunamadı." yaz.
6. Sadece tabloyu ve kısa bir özet metni döndür, gereksiz açıklamalardan kaçın.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        }
      });

      setResult(response.text || 'Sonuç alınamadı.');
    } catch (err) {
      console.error(err);
      setError('Arama sırasında bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans selection:bg-blue-100">
      {/* Header */}
      {hasSearched && (
        <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center gap-4 sm:gap-8 shadow-sm">
          <div 
            className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity" 
            onClick={() => { setHasSearched(false); setQuery(''); setResult(''); }}
          >
            <Filter className="w-8 h-8 text-blue-600" />
            <span className="text-2xl font-medium tracking-tight text-gray-800">FiltreBul</span>
          </div>
          <form onSubmit={handleSearch} className="flex-1 w-full max-w-3xl relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Parça numarası girin (örn: W 719/30)"
              className="w-full pl-5 pr-12 py-2.5 rounded-full border border-gray-300 hover:shadow-md focus:shadow-md focus:outline-none focus:border-blue-400 transition-all text-base sm:text-lg"
            />
            <button type="submit" className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-blue-600">
              <Search className="w-5 h-5" />
            </button>
          </form>
        </header>
      )}

      {/* Main Content */}
      <main className={`flex flex-col items-center px-4 ${hasSearched ? 'py-8 max-w-6xl mx-auto items-start' : 'pt-[25vh] sm:pt-[30vh]'}`}>
        
        {!hasSearched && (
          <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col items-center gap-4 mb-8">
              <div className="bg-blue-50 p-4 rounded-full">
                <Filter className="w-16 h-16 sm:w-20 sm:h-20 text-blue-600" />
              </div>
              <h1 className="text-5xl sm:text-6xl font-medium tracking-tight text-gray-800">FiltreBul</h1>
              <p className="text-gray-500 text-center max-w-md mt-2">
                8 farklı online katalogda kesin eşleşen filtre parça numaralarını saniyeler içinde bulun.
              </p>
            </div>
            <form onSubmit={handleSearch} className="w-full max-w-2xl relative mb-8">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Parça numarası girin (örn: W 719/30)"
                className="w-full pl-6 pr-14 py-4 rounded-full border border-gray-300 hover:shadow-lg focus:shadow-lg focus:outline-none focus:border-blue-400 transition-all text-lg sm:text-xl"
                autoFocus
              />
              <button type="submit" className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-blue-600 p-2">
                <Search className="w-6 h-6 sm:w-7 sm:h-7" />
              </button>
            </form>
            <div className="flex gap-4">
              <button onClick={() => handleSearch()} className="bg-gray-50 hover:bg-gray-100 text-gray-800 px-6 py-2.5 rounded-md text-sm font-medium border border-gray-200 transition-colors">
                Filtre Ara
              </button>
            </div>
          </div>
        )}

        {hasSearched && (
          <div className="w-full flex flex-col lg:flex-row gap-8 animate-in fade-in duration-500">
            {/* Left Column: AI Results */}
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-medium mb-4 text-gray-800 flex items-center gap-2">
                <Search className="w-5 h-5 text-blue-600" />
                Arama Sonuçları
              </h2>
              
              {loading ? (
                <div className="flex flex-col items-center justify-center py-24 text-gray-500 bg-white rounded-2xl border border-gray-200 shadow-sm">
                  <Loader2 className="w-10 h-10 animate-spin mb-4 text-blue-600" />
                  <p className="text-lg font-medium text-gray-700">Kataloglar taranıyor...</p>
                  <p className="text-sm text-gray-400 mt-2">Bu işlem birkaç saniye sürebilir.</p>
                </div>
              ) : error ? (
                <div className="bg-red-50 text-red-700 p-6 rounded-2xl flex items-start gap-3 border border-red-100">
                  <AlertCircle className="w-6 h-6 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-medium mb-1">Hata</h3>
                    <p>{error}</p>
                  </div>
                </div>
              ) : (
                <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
                  <div className="prose prose-blue prose-sm sm:prose-base max-w-none prose-tables:w-full prose-th:bg-gray-50 prose-th:p-3 prose-td:p-3 prose-tr:border-b prose-tr:border-gray-100 prose-a:text-blue-600 prose-a:no-underline hover:prose-a:underline">
                    <Markdown remarkPlugins={[remarkGfm]}>{result}</Markdown>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Manual Links */}
            <div className="w-full lg:w-80 shrink-0">
              <h2 className="text-xl font-medium mb-4 text-gray-800 flex items-center gap-2">
                <ExternalLink className="w-5 h-5 text-blue-600" />
                Manuel Arama
              </h2>
              <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200">
                <p className="text-sm text-gray-600 mb-4">
                  Sonuçları doğrudan katalog sitelerinde kontrol etmek için:
                </p>
                <div className="flex flex-col gap-2">
                  {getManualLinks(query).map((link) => (
                    <a
                      key={link.name}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all group"
                    >
                      <span className="font-medium text-gray-700 group-hover:text-blue-700 text-sm">{link.name}</span>
                      <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-blue-600" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
