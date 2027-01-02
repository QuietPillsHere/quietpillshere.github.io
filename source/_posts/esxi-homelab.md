---
title: 在工控机内折腾软路由
date: 2022-01-05 19:11:50
toc: true
categories:
  - 虚拟化
  - 软路由
tag: 
    - ESXI
    - OpenWRT
    - Linux
    - 路由器
---

## 1 - 前言
为了软路由专门搞工控机，难免会有“为一碟醋而包一桌饺子”的既视感。再加上家里的路由器，已刷了客制固件，满足了透明代理的需求。

> ![老可靠的R7000](/images/router-firmware.png)

那你为什么最终选择了工控机？毕竟花个300块很多余。这个事涉及一次搬家迁宽带，和上门安装的电信师傅，及"异常诱惑"的出厂重置按钮。

<div style="display: flex; gap: 12px; justify-content: center; align-items: flex-start; flex-wrap: wrap;">
  <figure style="flex: 0 1 45%; margin: 0; text-align: center;">
    <img src="/images/repair-man-with-button.jpeg" alt="" style="width: 100%; height: auto; border-radius: 6px;">
  </figure>
  <figure style="flex: 0 1 45%; margin: 0; text-align: center;">
    <img src="/images/repair-man-press-button.jpeg" alt="" style="width: 100%; height: auto; border-radius: 6px;">
  </figure>
</div>

就这样，连密码都来不及说出口，师傅的手指已经按下了重置按钮。出厂重置清除了软件包和网络设置，包括 JFFS 分区内的猫头软件。一不做，二不休，干脆直接上工控机，没有重置按钮，师傅就按不了了。

## 2 - 硬件选型
> ![倍思工控机](/images/j4125-mini-pc.jpg)

### 2.1 - 倍思J4125
一个黑色、安静的小东西就此登场了。得益于J4125的低功耗，简单的鳍片式外壳，是完全的被动散热。

我也选了乞丐配置😎，连WIFI网卡都没选，保留旧R7000路由搞定WIFI信号。
- 8G-DDR4内存
- 250G内置SSD
- 千兆网络lan接口x4
- USB-3.0接口x2（未来存储扩展需求）

> 和图片不一样，我选了4个lan口的机型
> 旧路由仍是瓶颈，它WIFI跑不到千兆，仅有线连接的设备能跑千兆

### 2.2 - ESXI操作系统
宿主机系统选择VMware的ESXI，加上我喜欢受苦😇，钦定了DELL的OEM版本。把rufus和ISO文件预备好，实际安装过程和其它Windows/Linux没有差别，而且异常地顺利。
> ![DELL_ESXI_7.0_Update#1](/images/vmware-esxi-webportal.png)

接下来是配置网卡直通，解锁全部性能，实际操作有2种方式，方法A潜在个小坑
- A.网页管理端
> 主机 --> 管理 --> 硬件 --> PCI设备 --> 切换直通
> ![如果设备列表显示灰色、无法选择切换直通，实际网卡可能支持硬件直通，只是驱动异常或不在官方支持的设备名单内，可尝试通过 Shell 指令绕过该限制，YMMV](/images/vmware-esxi-network-passthrough.png)
- B.ESXI Shell 终端
```bash 
 esxcli hardware pci pcipassthru set -d <网卡的PCIE地址> -e TRUE
```

## 3 - 网络架构
以下是我预想的网络拓扑图
> !["喜闻乐见"的旁路由](/images/network-topology.jpeg)

为什么R7000没有改成AP，而是搞成旁路由，即网友调笑的“物理懒惰驱动架构”呢？原因很简单，我的确是懒惰，不想整理电视机柜后的网线。

### 3.1 - 虚拟机
懒无止境，我就直接从网上下载OpenWRT的VMDK文件，来创建虚拟机。跳过系统引导安装步骤，和集成了常用插件。
> ![注意要从可信的源头下载，毕竟VMDK文件无法验证源码，有可能被预装后门](/images/openwrt-create-via-vdmk.png)
> ![创建虚拟机时，把网卡直通设备都选上](/images/openwrt-vm-setting.png)

### 3.2 - 网络配置
- 网络 --> DHCP/DNS --> 设置为网络内的唯一DHCP服务
> ![重点：主路由的DHCP必须关闭，网络内出现多个DHCP服务竞争，会出现断网和抽风，不要问我怎么知道的🤡](/images/openwrt-dhcp-setting.png)
- 网络 --> 接口 --> 设置上级路由为R7000
> !["喜闻乐见"的旁路由](/images/openwrt-dhcp-gateway.png)

### 3.3 - 插件
无脑上OpenClash👌，配置基本和MerlinClash几乎一致，除了以下要点：
- 开启“旁路由兼容”选项
> ![注意选项的额外说明：我的环境保留了1个WLAN+3个Lan口，日后可迁移R7000为AP](/images/openclash-extra-compa-setting.png)
- 停用IPv6代理和DNS功能
> ![国内服务许多边缘计算，和CDN服务会用IPv6协议，DNS挟持模式会把IPv6流量打到海外，此外大部分节点落地对IPv6支持有限](/images/openclash-disabled-ipv6.png)
> ![内核和服务正常运行](/images/openwrt-openclash-running.png)
> ![网络分流规则正常运行](/images/openclash-network-test.png)

## 4 - 尾声
把多余的插件卸载、清理掉，有空再搞🤡。

> 进一步，如何在公网访问OpenWRT服务：[{% post_link esxi-openwrt-p2p 使用Zerotier内网穿透访问Homelab服务 %}]。