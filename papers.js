/* Representative papers shown when a node (or edge label) on the maps is clicked.
   Years are first public release. ★ = key paper. */
window.PAPERS = {
  /* ---------- page 9, yellow box: a page of its own, not a paper list ---------- */
  zohcode: {
    lane: 'Mamba in code', title: 'Does Mamba Use Exact ZOH?',
    html: `<div class="zc">
        <div class="zc-l">
          <h4>The official Mamba code</h4>
          <pre><i>dA</i> = torch.exp(torch.einsum(<u>"bd,dn-&gt;bdn"</u>, dt, A))
<i>dB</i> = torch.einsum(<u>"bd,bn-&gt;bdn"</u>, dt, B)</pre>
          <table class="zc-t"><tr><th></th><th>Exact ZOH</th><th>Mamba code</th></tr>
            <tr><td class="m ck"><span class="ov">A</span></td><td class="m">e<sup>ΔA</sup></td><td class="m">e<sup>ΔA</sup><small>same</small></td></tr>
            <tr><td class="m cw"><span class="ov">B</span></td><td class="m">A<sup>−1</sup>(e<sup>ΔA</sup> − I) B</td><td class="m cw">ΔB<small>simpler</small></td></tr></table>
        </div>
        <div class="zc-r">
          <h4>Why this works: Taylor expansion</h4>
          <div class="zc-e m"><span>e<sup>ΔA</sup></span><span>= I + ΔA + (ΔA)<sup>2</sup>/2 + …</span><span class="cw"><span class="ov">B</span></span><span>= A<sup>−1</sup>(e<sup>ΔA</sup> − I) B</span><span></span><span>= (Δ + Δ<sup>2</sup>A/2 + …) B</span><span></span><span class="cw">≈ ΔB</span></div>
          <table class="zc-n"><tr><th>A = −1, B = 1</th><th>Exact <span class="ov">B</span></th><th>ΔB</th></tr><tr><th>Δ = 0.01</th><td>0.010</td><td>0.010</td></tr><tr><th>Δ = 0.1</th><td>0.095</td><td>0.100</td></tr><tr><th>Δ = 1</th><td>0.632</td><td>1.000</td></tr></table>
        </div>
      </div>
      <ul class="zc-k"><li>A good match when ΔA is small. The gap grows with Δ.</li><li>So Mamba does not promise the same memory at every sampling rate.</li></ul>
      <div class="zc-s"><blockquote>“Mamba-1 and Mamba-2 actually used an additional approximation in the released implementation.”<cite>Mamba-3 paper (2026), Section 3.1.1, Overview of Exponential-Adjusted Discretization <a href="https://arxiv.org/pdf/2603.15569#page=5" target="_blank" rel="noopener noreferrer">arXiv 2603.15569 ↗</a></cite></blockquote>
        <p><b>Sources</b> <a href="https://github.com/state-spaces/mamba/issues/129" target="_blank" rel="noopener noreferrer">GitHub issue #129 ↗</a> Albert Gu (Mamba author): simpler code, similar performance expected. &nbsp;·&nbsp; <a href="https://github.com/state-spaces/mamba/blob/main/mamba_ssm/modules/mamba_simple.py" target="_blank" rel="noopener noreferrer">Code: mamba_simple.py ↗</a></p></div>`,
  },
  /* ---------- recurrence ---------- */
  rnn: {
    lane: 'Recurrence', title: 'Vanilla RNN', question: 'Can a network carry a hidden state through time?',
    papers: [
      { year: 1990, title: 'Finding Structure in Time', by: 'Elman · Cognitive Science', note: 'The Elman RNN.' },
      { star: true, year: 1994, title: 'Learning Long-Term Dependencies with Gradient Descent Is Difficult', by: 'Bengio, Simard, Frasconi · IEEE TNN', note: 'Why RNNs fail on long-range dependencies: vanishing gradients.' },
    ],
  },
  seq2seq: {
    lane: 'Recurrence', title: 'Encoder–Decoder RNN', question: 'Can one RNN read a sequence and another write a new one?',
    papers: [
      { year: 1990, title: 'Finding Structure in Time', by: 'Elman · Cognitive Science', note: 'The Elman RNN.' },
      { star: true, year: 2014, title: 'Learning Phrase Representations using RNN Encoder–Decoder for Statistical Machine Translation', by: 'Cho et al. · EMNLP', note: 'Names the RNN encoder–decoder; also introduces the GRU.' },
      { star: true, year: 2014, title: 'Sequence to Sequence Learning with Neural Networks', by: 'Sutskever, Vinyals, Le · NeurIPS', note: 'Two deep LSTMs: one encodes the input into a fixed-size vector, one decodes it.' },
    ],
  },
  lstm: {
    lane: 'Recurrence', title: 'LSTM / GRU', question: 'Can gates keep memory and gradients alive over long spans?',
    papers: [
      { star: true, year: 1997, title: 'Long Short-Term Memory', by: 'Hochreiter, Schmidhuber · Neural Computation', note: 'Memory cell with gated, constant error flow.' },
      { year: 2000, title: 'Learning to Forget: Continual Prediction with LSTM', by: 'Gers, Schmidhuber, Cummins · Neural Computation', note: 'Adds the forget gate. The 1997 LSTM had none.' },
      { year: 2014, title: 'Learning Phrase Representations using RNN Encoder–Decoder for Statistical Machine Translation', by: 'Cho et al. · EMNLP', note: 'GRU: reset and update gates.' },
    ],
  },
  qrnn: {
    lane: 'Recurrence', title: 'Gated Linear RNN (QRNN / SRU)', question: 'Can we keep gating but make RNN training parallel?',
    papers: [
      { star: true, year: 2016, title: 'Quasi-Recurrent Neural Networks', by: 'Bradbury et al. · ICLR 2017', note: 'Gates computed in parallel; only a light element-wise recurrence stays sequential.' },
      { year: 2017, title: 'Simple Recurrent Units for Highly Parallelizable Recurrence', by: 'Lei et al. · EMNLP 2018', note: 'A highly parallelizable recurrent unit.' },
    ],
  },
  gatedref: {
    lane: 'Recurrence', title: 'Gated Linear RNN', question: 'Can we keep gating but make RNN training parallel?',
    papers: [
      { star: true, year: 2024, title: 'Griffin: Mixing Gated Linear Recurrences with Local Attention for Efficient Language Models', by: 'De et al. · arXiv:2402.19427', note: 'Proposes the RG-LRU, a newer gated linear recurrence, and compares its gate with Mamba and GRU.' },
      { year: 2016, title: 'Quasi-Recurrent Neural Networks', by: 'Bradbury et al. · ICLR 2017', note: 'Gates computed in parallel; only a light element-wise recurrence stays sequential.' },
      { year: 2017, title: 'Simple Recurrent Units for Highly Parallelizable Recurrence', by: 'Lei et al. · EMNLP 2018', note: 'A highly parallelizable recurrent unit.' },
    ],
  },
  linref: {
    lane: 'Recurrence', title: 'Linear RNN', question: 'What happens when the recurrent path has no nonlinearity?',
    papers: [
      { star: true, year: 2023, title: 'Resurrecting Recurrent Neural Networks for Long Sequences', by: 'Orvieto et al. · ICML 2023', note: 'Makes the recurrence linear and diagonal, and matches deep SSMs on long sequences (LRU).' },
      { year: 2017, title: 'Parallelizing Linear Recurrent Neural Nets Over Sequence Length', by: 'Martin, Cundy · ICLR 2018', note: 'Parallel scan for linear recurrences.' },
    ],
  },
  lrnn: {
    lane: 'Recurrence', title: 'Gated Linear RNN and Linear RNN', question: 'Can an RNN be trained in parallel over time?',
    papers: [
      { star: true, year: 2016, title: 'Quasi-Recurrent Neural Networks', by: 'Bradbury et al. · ICLR 2017', note: 'Gates computed in parallel; only a light element-wise recurrence stays sequential.' },
      { year: 2017, title: 'Simple Recurrent Units for Highly Parallelizable Recurrence', by: 'Lei et al. · EMNLP 2018', note: 'A highly parallelizable recurrent unit.' },
      { star: true, year: 2017, title: 'Parallelizing Linear Recurrent Neural Nets Over Sequence Length', by: 'Martin, Cundy · ICLR 2018', note: 'Parallel scan for linear recurrences.' },
    ],
  },
  linrnn: {
    lane: 'Recurrence', title: 'Linear RNN', question: 'If the recurrence is linear, can we train it in parallel over time?',
    papers: [
      { star: true, year: 2017, title: 'Parallelizing Linear Recurrent Neural Nets Over Sequence Length', by: 'Martin, Cundy · ICLR 2018', note: 'Parallel scan for linear recurrences.' },
    ],
  },
  lru: {
    lane: 'Recurrence ↔ State Space', title: 'LRU', question: 'What must change in an RNN to match S4 on long sequences?',
    papers: [
      { star: true, year: 2023, title: 'Resurrecting Recurrent Neural Networks for Long Sequences', by: 'Orvieto et al. · ICML 2023', note: 'Linearization, diagonalization, complex-valued states, stable initialization, normalization, parallel scan. The key bridge between RNNs and SSMs.' },
    ],
  },
  rglru: {
    lane: 'Recurrence', title: 'RG-LRU / xLSTM', question: 'Can modern gated linear recurrences scale to language models?',
    papers: [
      { star: true, year: 2024, title: 'Griffin: Mixing Gated Linear Recurrences with Local Attention for Efficient Language Models', by: 'De et al. · Google DeepMind', note: 'RG-LRU (Hawk); Griffin adds local attention.' },
      { year: 2024, title: 'xLSTM: Extended Long Short-Term Memory', by: 'Beck et al. · NeurIPS 2024', note: 'Exponential gating and matrix memory.' },
    ],
  },

  /* ---------- attention ---------- */
  attnrnn: {
    lane: 'Attention', title: 'Attention-based RNN', question: 'Must the whole source sentence fit into one fixed-size vector?',
    papers: [
      { star: true, year: 2014, title: 'Neural Machine Translation by Jointly Learning to Align and Translate', by: 'Bahdanau, Cho, Bengio · ICLR 2015', note: 'Attention removes the fixed-size context bottleneck.' },
    ],
  },
  tf: {
    lane: 'Attention', title: 'Transformer (MHA)', question: 'Can attention alone model sequences, without recurrence?',
    papers: [
      { star: true, year: 2017, title: 'Attention Is All You Need', by: 'Vaswani et al. · NeurIPS', note: 'Self-attention and multi-head attention (MHA).' },
    ],
  },
  linattn: {
    lane: 'Linear Attention', title: 'Linear Attention', question: 'Can attention be written as a recurrence?',
    formula: 'H<sub>t</sub> = H<sub>t−1</sub> + v<sub>t</sub>k<sub>t</sub><sup>⊤</sup> &nbsp;·&nbsp; accumulate',
    papers: [
      { star: true, year: 2020, title: 'Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention', by: 'Katharopoulos et al. · ICML 2020', note: 'Kernelized attention has a recurrent form with a fixed-size state.' },
    ],
  },
  flash: {
    lane: 'Attention', title: 'FlashAttention', question: 'Can exact softmax attention run faster by changing only memory access?',
    papers: [
      { year: 2022, title: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness', by: 'Dao et al. · NeurIPS 2022', note: 'Same math as softmax attention; tiling, kernel fusion and recomputation in SRAM. Mamba’s selective scan reuses these hardware ideas (Mamba §3.3.2).' },
    ],
  },
  gla: {
    lane: 'Linear Attention', title: 'Gated Linear Attention', question: 'Can linear attention learn to forget?',
    formula: 'H<sub>t</sub> = G<sub>t</sub> ⊙ H<sub>t−1</sub> + v<sub>t</sub>k<sub>t</sub><sup>⊤</sup> &nbsp;·&nbsp; forget + accumulate',
    papers: [
      { star: true, year: 2023, title: 'Gated Linear Attention Transformers with Hardware-Efficient Training', by: 'Yang et al. · ICML 2024', note: 'Data-dependent forget gate and chunk-wise training. First public Dec 2023.' },
    ],
  },
  deltanet: {
    lane: 'Linear Attention', title: 'DeltaNet', question: 'Can memory correct what it stored, not just add to it?',
    formula: 'H<sub>t</sub> = H<sub>t−1</sub> + β<sub>t</sub>(v<sub>t</sub> − H<sub>t−1</sub>k<sub>t</sub>)k<sub>t</sub><sup>⊤</sup> &nbsp;·&nbsp; retrieve + correct',
    papers: [
      { star: true, year: 2024, title: 'Parallelizing Linear Transformers with the Delta Rule over Sequence Length', by: 'Yang et al. · NeurIPS 2024', note: 'Delta-rule memory updates, trained in parallel.' },
    ],
  },
  gdn: {
    lane: 'Linear Attention', title: 'Gated DeltaNet', question: 'Can we combine forgetting (gating) with correction (delta rule)?',
    formula: 'H<sub>t</sub> = α<sub>t</sub>H<sub>t−1</sub> + β<sub>t</sub>(v<sub>t</sub> − α<sub>t</sub>H<sub>t−1</sub>k<sub>t</sub>)k<sub>t</sub><sup>⊤</sup> &nbsp;·&nbsp; forget + retrieve + correct',
    papers: [
      { star: true, year: 2024, title: 'Gated Delta Networks: Improving Mamba2 with Delta Rule', by: 'Yang, Kautz, Hatamizadeh · ICLR 2025', note: 'Mamba-2’s gating plus the delta rule. Used in Qwen3.5’s hybrid layers.' },
    ],
  },

  /* ---------- KV cache compression ---------- */
  mqa: {
    lane: 'KV Cache Compression', title: 'MQA', question: 'Compress what? → the number of KV heads',
    papers: [
      { star: true, year: 2019, title: 'Fast Transformer Decoding: One Write-Head is All You Need', by: 'Shazeer', note: 'All query heads share a single K/V head.' },
    ],
  },
  gqa: {
    lane: 'KV Cache Compression', title: 'GQA', question: 'Compress what? → the number of KV heads (per group)',
    papers: [
      { star: true, year: 2023, title: 'GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints', by: 'Ainslie et al. · EMNLP 2023', note: 'Query heads share K/V within groups.' },
    ],
  },
  mla: {
    lane: 'KV Cache Compression', title: 'MLA', question: 'Compress what? → the KV feature dimension',
    papers: [
      { star: true, year: 2024, title: 'DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model', by: 'DeepSeek-AI', note: 'Multi-head Latent Attention: cache a low-rank latent instead of full K/V. Read the MLA section.' },
    ],
  },
  dsa: {
    lane: 'KV Cache Compression', title: 'DeepSeek Sparse Attention', question: 'Compress what? → the number of tokens attended',
    papers: [
      { year: 2025, title: 'DeepSeek-V3.2-Exp', by: 'DeepSeek-AI', note: 'First release of DSA.' },
      { star: true, year: 2025, title: 'DeepSeek-V3.2: Pushing the Frontier of Open Large Language Models', by: 'DeepSeek-AI', note: 'Sparse token selection. Read the DSA section.' },
    ],
  },
  csa: {
    lane: 'KV Cache Compression', title: 'CSA / HCA', question: 'Compress what? → the sequence itself (time axis)',
    papers: [
      { star: true, year: 2026, title: 'DeepSeek-V4: Towards Highly Efficient Million-Token Context Intelligence', by: 'DeepSeek-AI', note: 'Compressed Sparse Attention (temporal compression + sparse selection) and Heavily Compressed Attention (temporal compression). Read the hybrid attention architecture section.' },
    ],
  },

  /* ---------- state space ---------- */
  ssm: {
    lane: 'State Space', title: 'Classical State Space Model', question: 'Can a hidden state summarize a system observed over time?',
    papers: [
      { year: 1960, title: 'A New Approach to Linear Filtering and Prediction Problems', by: 'Kalman · J. Basic Engineering', note: 'State-space estimation (Kalman filter).' },
    ],
  },
  hippo: {
    lane: 'State Space', title: 'HiPPO', question: 'How do we compress the past into a finite vector?',
    papers: [
      { star: true, year: 2020, title: 'HiPPO: Recurrent Memory with Optimal Polynomial Projections', by: 'Gu et al. · NeurIPS 2020', note: 'Online polynomial projection of the input history. The theory behind S4’s A matrix.' },
    ],
  },
  lssl: {
    lane: 'State Space', title: 'LSSL', question: 'Can a continuous-time system be used as a deep-learning layer?',
    papers: [
      { star: true, year: 2021, title: 'Combining Recurrent, Convolutional, and Continuous-time Models with Linear State-Space Layers', by: 'Gu et al. · NeurIPS 2021', note: 'One layer, three views: recurrent, convolutional, continuous-time (ODE).' },
    ],
  },
  s4: {
    lane: 'State Space', title: 'S4', question: 'Can a structured state matrix be computed efficiently?',
    papers: [
      { star: true, year: 2021, title: 'Efficiently Modeling Long Sequences with Structured State Spaces', by: 'Gu, Goel, Ré · ICLR 2022', note: 'Structured (NPLR) state matrix; fast convolution kernel.' },
    ],
  },
  s4d: {
    lane: 'State Space', title: 'S4D', question: 'Can the matrix structure be simplified to a diagonal?',
    papers: [
      { year: 2022, title: 'On the Parameterization and Initialization of Diagonal State Space Models', by: 'Gu et al. · NeurIPS 2022', note: 'Diagonal SSMs match S4 with a much simpler form.' },
    ],
  },
  mamba: {
    lane: 'State Space', title: 'Mamba', question: 'Can the model choose what to keep, depending on the input?',
    link: 'Relation to Transformers: seeks a capability of attention, content-based selection.',
    formula: 'Δ, B, C = f(x<sub>t</sub>) &nbsp;·&nbsp; input-dependent (selective) SSM',
    papers: [
      { star: true, year: 2023, title: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces', by: 'Gu, Dao · COLM 2024', note: 'Selective SSM + hardware-aware parallel scan. Selection: §3.1–3.5.' },
      { year: 2022, title: 'Hungry Hungry Hippos: Towards Language Modeling with State Space Models', by: 'Fu et al. · ICLR 2023', note: 'H3: background for the Mamba block design (§3.4).' },
      { year: 2022, title: 'Transformer Quality in Linear Time', by: 'Hua et al. · ICML 2022', note: 'Gated Attention Unit (GAU): background for the Mamba block design (§3.4).' },
    ],
  },
  mamba2: {
    lane: 'State Space', title: 'Mamba-2', question: 'Can attention and SSMs be unified?',
    link: 'Relation to Transformers: establishes the math link between linear attention and SSMs.',
    formula: 'H<sub>t</sub> = α<sub>t</sub>H<sub>t−1</sub> + v<sub>t</sub>k<sub>t</sub><sup>⊤</sup> &nbsp;·&nbsp; scalar decay + accumulate',
    papers: [
      { star: true, year: 2024, title: 'Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality', by: 'Dao, Gu · ICML 2024', note: 'SSD: a scalar-decay SSM equals a masked linear attention.' },
    ],
  },
  mamba3: {
    lane: 'State Space', title: 'Mamba-3', question: 'Can a limited state be made more expressive?',
    link: 'Relation to Transformers: improves the SSM’s own state expressivity and inference efficiency.',
    papers: [
      { star: true, year: 2026, title: 'Mamba-3: Improved Sequence Modeling using State Space Principles', by: 'Preprint', note: 'Complex-valued state, trapezoidal discretization, MIMO.' },
    ],
  },

  /* ---------- hybrid ---------- */
  hybrid: {
    lane: 'Hybrid Architecture', title: 'Hybrid LLMs', question: 'Can a model use both kinds of memory together?',
    papers: [
      { star: true, year: 2024, title: 'An Empirical Study of Mamba-based Language Models', by: 'Waleffe et al. · NVIDIA', note: 'Pure Mamba vs. hybrid: where Mamba struggles and how a few attention layers help.' },
      { year: 2023, title: 'Zoology: Measuring and Improving Recall in Efficient Language Models', by: 'Arora et al.', note: 'Associative recall and memory interference in efficient models.' },
      { year: 2024, title: 'Repeat After Me: Transformers are Better than State Space Models at Copying', by: 'Jelassi et al. · ICML 2024', note: 'A fixed-size state limits copying and retrieval.' },
    ],
  },
  griffin: {
    lane: 'Hybrid Architecture', title: 'Griffin', question: 'RG-LRU + local attention',
    papers: [
      { star: true, year: 2024, title: 'Griffin: Mixing Gated Linear Recurrences with Local Attention for Efficient Language Models', by: 'De et al. · Feb 2024', note: 'Gated linear recurrence mixed with local attention.' },
    ],
  },
  jamba: {
    lane: 'Hybrid Architecture', title: 'Jamba', question: 'Mamba + attention + MoE',
    papers: [
      { star: true, year: 2024, title: 'Jamba: A Hybrid Transformer-Mamba Language Model', by: 'Lieber et al. · Mar 2024', note: 'Interleaves Mamba and attention layers, with MoE.' },
      { star: true, year: 2024, title: 'An Empirical Study of Mamba-based Language Models', by: 'Waleffe et al. · Jun 2024', note: 'Controlled comparison of pure Mamba and hybrids.' },
    ],
  },
  nemotron: {
    lane: 'Hybrid Architecture', title: 'Nemotron 3', question: 'Mamba-2 + attention + MoE',
    papers: [
      { star: true, year: 2025, title: 'Nemotron 3 Nano: Open, Efficient Mixture-of-Experts Hybrid Mamba-Transformer Model for Agentic Reasoning', by: 'NVIDIA · Dec 2025', note: 'Mamba-2 layers with a few attention layers and MoE.' },
    ],
  },
  qwen: {
    lane: 'Hybrid Architecture', title: 'Qwen3.5', question: 'Gated DeltaNet + gated attention',
    papers: [
      { star: true, year: 2026, title: 'Qwen3.5: Towards Native Multimodal Agents', by: 'Qwen Team · Feb 2026 · technical blog (not a paper)', note: 'Gated DeltaNet layers mixed with gated attention.' },
      { year: 2026, title: 'Qwen3.5-35B-A3B', by: 'Official model card', note: '3:1 hybrid layout (Gated DeltaNet : attention).' },
    ],
  },

  /* ---------- edge labels ---------- */
  sel: {
    lane: 'Transformer → Mamba', title: 'Content-based Selection', question: 'Mamba-1 wants a capability attention has: choosing what matters by content.',
    papers: [
      { star: true, year: 2023, title: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces', by: 'Gu, Dao', note: 'Read §3.1–3.5: motivation and the selection mechanism.' },
    ],
  },
  gate: {
    lane: 'Gated RNN → Mamba', title: 'Gating Mechanism', question: 'Selection generalizes the gates of classical RNNs.',
    papers: [
      { star: true, year: 2023, title: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces', by: 'Gu, Dao', note: 'Read §3.5: how selection connects to RNN gating.' },
    ],
  },
  ssd: {
    lane: 'Linear Attention → Mamba-2', title: 'State Space Duality (SSD)', question: 'Linear attention and SSMs are two views of the same computation.',
    papers: [
      { star: true, year: 2024, title: 'Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality', by: 'Dao, Gu · ICML 2024', note: 'Read the structured state space duality sections.' },
    ],
  },
};
