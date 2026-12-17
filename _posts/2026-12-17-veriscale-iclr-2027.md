---
layout: blog_post
title: "VeriScale 被 ICLR 2027 接收 🎉 AND 一点个人心得"
date: 2026-12-17 22:00:00 +0800
lang: zh-CN
permalink: /blog/veriscale-iclr-2027/
---

被团队里的学长带飞，认可 ICLR 的含金量了 :)

![VeriScale 的 ICLR 2027 接收通知]({{ '/assets/images/blog/veriscale-iclr-2027.png' | relative_url }})

简单介绍一下这篇文章的工作。

- **Verina** 是一套用于评估大语言模型生成的代码、规格说明（specification）与机器可验证证明之间一致性的基准。我们在此基础上扩充测试集，并筛选高质量的测试。
- **VeriScale** 利用对抗函数等方法扩增样本并筛选测试，构建了 **VerinaPlus** 和轻量版 **VerinaLite**。两者的规模分别是原始 Verina 测试集的 **83 倍以上**和 **14 倍**。
- 我们通过 **Lean 类型检查和前置条件验证**筛选候选测试，提升测试集发现规格说明错误和生成代码缺陷的能力，并用这些测试集评估了多种大模型。

还是大四的时候完成的工作，突然回想起当时在四人宿舍间里每周晚上听组会、交流进展的时光，感谢老师们的指导和当时默默努力的自己。感谢学长带飞~👍
