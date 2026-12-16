# Mind the Cache: Agentic KV Memory Control for World Action Models

**AMiND**: **A**gentic **M**emory **i**n the **N**ative KV of the **D**iT action expert

[Junyan Wang](https://scholar.google.com/citations?user=5yS_tTUAAAAJ)<sup>1</sup>, Zheyuan Liu<sup>1</sup>, Bo Miao<sup>1</sup>, Kangyi Ji<sup>7</sup>, Qi Chen<sup>1</sup>, Yang Bai<sup>3</sup>, Bingzhang Hu<sup>4</sup>, Xinyu Zhang<sup>5</sup>, Feng Zheng<sup>6,7</sup>, [Anton van den Hengel](https://researchers.adelaide.edu.au/profile/anton.vandenhengel)<sup>1,2</sup>, [Dong Gong](https://donggong1.github.io/)<sup>8,✉</sup>

<sup>1</sup>AIML, Adelaide University, <sup>2</sup>Metacognition, <sup>3</sup>A\*STAR, <sup>4</sup>CAS, <sup>5</sup>Monash University, <sup>6</sup>SUSTech, <sup>7</sup>Spatialtemporal AI, <sup>8</sup>UNSW

<sup>✉</sup>Corresponding author

[![Project Page](https://img.shields.io/badge/Project-Page-a22799)](https://artificer-ai-lab.github.io/AMiND)
[![arXiv](https://img.shields.io/badge/arXiv-2612.24836-b31b1b)](https://arxiv.org/abs/2612.24836)
[![PDF](https://img.shields.io/badge/PDF-Paper-555555)](https://artificer-ai-lab.github.io/AMiND/paper/AMiND.pdf)
[![Video](https://img.shields.io/badge/Video-2%20min-1c1b1a)](https://artificer-ai-lab.github.io/AMiND/assets/video/amind_full_light.mp4)

<p align="center">
  <a href="https://artificer-ai-lab.github.io/AMiND"><img src="assets/amind_demo.webp" width="100%" alt="AMiND on the real-robot Cover task: the robot on the left; the agent's task state and the native KV of each action chunk on the right"></a>
</p>
<p align="center"><sub>The real-robot Cover trial from the project page, at 3× speed. The agent reasons over its task state (top right) and, before every action chunk, writes the native KV that the action expert reads (bottom right).</sub></p>

**TL;DR:** AMiND lets a vision-language agent control the memory of a world action model (WAM). Instead of instructing the policy in language, points or boxes, the agent keeps a long-term memory of the task in text and, before every action chunk, writes a working memory of progress, keyframes and regions into the WAM's native keys and values (KV), the cache that the action expert attends to. The agent's reasoning and predictions thus reach the WAM's execution directly.

**Project page:** https://artificer-ai-lab.github.io/AMiND (its source is on the [`gh-pages`](https://github.com/Artificer-AI-Lab/AMiND/tree/gh-pages) branch)

## Abstract
World action models (WAMs) jointly predict future video and actions. Most WAMs act from the current observation or a short history. In memory-dependent manipulation, the information that a later step depends on disappears from view before it is needed. Memory-augmented WAMs keep a memory of past frames inside the WAM and learn from demonstrations to update and reason over this memory. Agentic approaches instead assign this reasoning to an agent, which instructs a policy through language, points or bounding boxes. However, the policy receives the past only through this instruction, from which it does not reliably recover fine visual details, such as the exact pose that an object held earlier, even when stated precisely. To connect the reasoning and prediction of an agent directly to the execution of the WAM, we propose agentic KV memory control, in which, instead of *instructing* the policy, a reasoning agent controls the memory of a WAM by writing into and manipulating its native keys and values (KV), the cache that the action expert attends to. In the proposed method, termed AMiND, the agent, a vision-language model, maintains a long-term memory in text, as the task state. It decides what to remember by grounding a task schema in each episode, and when to update this memory by verifying whether a step has succeeded. Before every action chunk, the agent reasons over its long-term memory and writes a working memory for the current step into the native KV in three parts: the progress as KV encoded from text, the keyframes as the WAM's own KV of past frames, and the regions as marks on the current frame's KV. The action expert reads the working memory with its own attention, as it reads the current observation. The agent's reasoning and prediction are thus connected directly to the WAM's execution. AMiND achieves average success rates of 95.8% on RMBench and 92.1% on RoboTwin-MeM.

## Citation
```bibtex
@article{wang2026amind,
  title   = {Mind the Cache: Agentic KV Memory Control for World Action Models},
  author  = {Wang, Junyan and Liu, Zheyuan and Miao, Bo and Ji, Kangyi and Chen, Qi and Bai, Yang and Hu, Bingzhang and Zhang, Xinyu and Zheng, Feng and van den Hengel, Anton and Gong, Dong},
  journal = {arXiv preprint arXiv:2612.24836},
  year    = {2026}
}
```
