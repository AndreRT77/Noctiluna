// --- CONFIGURAÇÃO ---
const API_BASE = 'https://api.lyrics.ovh';
const mainContent = document.getElementById('main-content');
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');

// --- DADOS ESTÁTICOS (PLANO B) ---
// Usados caso a API esteja fora do ar ou lenta demais.
// Isso garante que o site SEMPRE abra com conteúdo bonito.
const fallbackData = [
    {
        title: "Ghost of Perdition",
        artist: { name: "Opeth" },
        album: { cover_xl: "https://e-cdns-images.dzcdn.net/images/cover/2a756317b6a4b95388c2222d326f5904/1000x1000-000000-80-0-0.jpg" }
    },
    {
        title: "My Twin",
        artist: { name: "Katatonia" },
        album: { cover_xl: "https://e-cdns-images.dzcdn.net/images/cover/5a363a0333204902a78107755e37803e/1000x1000-000000-80-0-0.jpg" }
    },
    {
        title: "Sorrow and the Blue",
        artist: { name: "Swallow The Sun" },
        album: { cover_xl: "https://e-cdns-images.dzcdn.net/images/cover/6c65b1d50c7dfce0f4236a0487770f5e/1000x1000-000000-80-0-0.jpg" }
    },
    {
        title: "Routine",
        artist: { name: "Steven Wilson" },
        album: { cover_xl: "https://e-cdns-images.dzcdn.net/images/cover/e4d02636a0054792bc490529d4791523/1000x1000-000000-80-0-0.jpg" }
    },
    {
        title: "Darker Thoughts",
        artist: { name: "Paradise Lost" },
        album: { cover_xl: "https://e-cdns-images.dzcdn.net/images/cover/c465625076394348911526425110435c/1000x1000-000000-80-0-0.jpg" }
    },
    {
        title: "Sleepwalkers",
        artist: { name: "Draconian" },
        album: { cover_xl: "https://e-cdns-images.dzcdn.net/images/cover/8a7199c080354452a2333703998782f0/1000x1000-000000-80-0-0.jpg" }
    }
];

// Termos aleatórios para variar a Home a cada visita (mas fazendo só 1 pedido)
const randomSearchTerms = ['Gothic Metal', 'Doom Metal', 'Progressive Rock', 'Atmospheric Metal', 'Dark Wave'];

// --- FUNÇÕES DE NAVEGAÇÃO ---

function goHome() {
    renderHomeSmart();
}

function showLoader() {
    mainContent.innerHTML = '<div class="loader"></div>';
}

// --- HOME OTIMIZADA ---
async function renderHomeSmart() {
    showLoader();

    // Sorteia um termo da lista para buscar
    const term = randomSearchTerms[Math.floor(Math.random() * randomSearchTerms.length)];
    
    // Controle de tempo: Se a API demorar > 3s, usamos o fallback
    const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), 3000)
    );

    try {
        // Tenta buscar na API ou estoura o tempo
        const response = await Promise.race([
            fetch(`${API_BASE}/suggest/${term}`),
            timeoutPromise
        ]);

        const data = await response.json();
        
        // Se a API retornar vazio ou erro, força o erro para cair no catch
        if (!data.data || data.data.length === 0) throw new Error("Sem dados");

        // Renderiza com dados da API
        renderGrid(data.data, `Sugestões: ${term}`);

    } catch (error) {
        console.warn("Usando dados de backup (API lenta ou offline)", error);
        // Se der erro ou timeout, renderiza o Fallback instantaneamente
        renderGrid(fallbackData, "Destaques do Noctiluna");
    }
}

// Função genérica para desenhar o Grid de Cards
function renderGrid(trackList, titleText) {
    // Filtra para garantir que tem imagem e limita a 12 itens
    const safeList = trackList.filter(t => t.album && t.album.cover_xl).slice(0, 12);
    
    const html = `
        <div class="section-title">${titleText}</div>
        <div class="grid-container">
            ${safeList.map(track => `
                <div class="card" onclick="fetchLyrics('${track.artist.name}', '${track.title}', '${track.album.cover_xl}')">
                    <img src="${track.album.cover_xl}" class="card-img" alt="${track.title}">
                    <div class="card-overlay">
                        <div class="card-title">${track.title}</div>
                        <div class="card-artist">${track.artist.name}</div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    mainContent.innerHTML = html;
}

// --- BUSCA ---

async function search(query) {
    showLoader();
    try {
        const res = await fetch(`${API_BASE}/suggest/${query}`);
        const data = await res.json();
        renderResults(query, data.data);
    } catch (error) {
        console.error(error);
        mainContent.innerHTML = `<div class="section-title">Erro de conexão. Tente novamente.</div>`;
    }
}

function renderResults(query, data) {
    if (!data || data.length === 0) {
        mainContent.innerHTML = `<div class="section-title">Nenhum rastro encontrado para "${query}"</div>`;
        return;
    }

    const html = `
        <div class="section-title">Resultados para: "${query}"</div>
        <div class="results-list">
            ${data.map(track => `
                <div class="result-item" onclick="fetchLyrics('${track.artist.name}', '${track.title}', '${track.album.cover_medium}')">
                    <img src="${track.album.cover_medium}" class="result-thumb" alt="${track.title}">
                    <div class="result-info">
                        <div class="badge">Letra</div>
                        <h3 style="color:white; margin-bottom:5px;">${track.title}</h3>
                        <p style="color:#aaa; font-size:0.9rem;">${track.artist.name} • ${track.album.title}</p>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    mainContent.innerHTML = html;
}

// --- PÁGINA DE LETRAS ---

async function fetchLyrics(artist, title, coverImg) {
    showLoader();
    try {
        const res = await fetch(`${API_BASE}/v1/${artist}/${title}`);
        const data = await res.json();

        if (data.lyrics) {
            renderLyricsView(artist, title, data.lyrics, coverImg);
        } else {
            // Tentativa extra: limpar titulo (remover parenteses)
            const cleanTitle = title.split('(')[0].trim();
            if(cleanTitle !== title) {
                const res2 = await fetch(`${API_BASE}/v1/${artist}/${cleanTitle}`);
                const data2 = await res2.json();
                if(data2.lyrics) {
                    renderLyricsView(artist, title, data2.lyrics, coverImg);
                    return;
                }
            }
            
            mainContent.innerHTML = `
                <div style="text-align:center; margin-top:50px;">
                    <h2>Letra não encontrada nas estrelas...</h2>
                    <p style="color:#888; margin-top:10px;">A API pública não possui a letra exata desta música.</p>
                    <button onclick="goHome()" style="margin-top:20px; padding:10px 20px; cursor:pointer;">Voltar</button>
                </div>`;
        }
    } catch (error) {
        mainContent.innerHTML = `<div class="section-title">Erro ao buscar a letra. Tente outra música.</div>`;
    }
}

function renderLyricsView(artist, title, lyrics, coverImg) {
    const formattedLyrics = lyrics.replace(/\n/g, '<br>');

    const html = `
        <div class="lyrics-container">
            <div class="lyrics-header">
                <img src="${coverImg}" class="artist-avatar-large" alt="${artist}">
                <h1 class="song-title">${title}</h1>
                <h2 class="song-artist">${artist}</h2>
            </div>

            <div class="lyrics-text">
                ${formattedLyrics}
            </div>
            
            <button onclick="goHome()" style="background:transparent; border:1px solid #7B00FF; color:white; padding:12px 30px; border-radius:30px; cursor:pointer; margin-top:40px; font-weight:bold; transition:0.3s;">
                Voltar ao Início
            </button>
        </div>
    `;
    mainContent.innerHTML = html;
    window.scrollTo(0,0);
}

// --- EVENTOS ---

if(searchForm) {
    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const term = searchInput.value.trim();
        if (term) search(term);
    });
}

// Inicializa o site
goHome();