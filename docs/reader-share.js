// Local-only preparation. No third-party SDK, pixel, or network QR request.
(function () {
  "use strict";
  const base = "https://goupenguin.github.io/deepread-studio/";
  const second = (document.body.dataset.statKey || "").startsWith("b2_");
  const book = second ? "《本垒失守》" : "《百亿深渊》";
  const codes = {
  "https://goupenguin.github.io/deepread-studio/bookshelf.html": "If7Q2T/BeXPQbonEK7dTClXbpQ1C7BM95Qf6qqr+AfeBALcz9SWiKh6b5u0pT2gfIUavdaYswe0whqnqElLoc9tN3K9NPu4iBrb2d7/wls6nSnUw+P5AZweV67Rey42G83BBeZ+aQviAT85GP7QlahBYV/Hrp5N/vdZpfIbrDbTZBG238f7UxQoA",
  "https://goupenguin.github.io/deepread-studio/mizuhara/index.html": "Jf7OGFv8EjuuUG6HUay7dV9U5duqnhOuwVfsNQf6qqqv4BvQsACL05gnyAmhteeZzdxmQcAP/mRg9YRgc4hO0pxi+c0l99EfLWD1VrAzl3FtdOHHntQznolwwMkFYWqd+3JmTPCew35evFeNt+GyNNckmINkasG0xQzOXFxIGfu7MmxwDtH+gF/StEP6xQaqEEddYR66wjOP/dBG6zlujzp+kQQgy2Vv6x35V4A=",
  "https://goupenguin.github.io/deepread-studio/ep01.html": "If4s2T/BA8UQbqshi7dfWlXbqZOa7BYcEQf6qqr+AZJaAL4HQ74ODD6bzIBjotIaV93P8wKsxQ1/+xz6kImFALFN3IrcU1jmr2+bwdFxFtGA74PuLikN18sZ+7Zefhtdado8zZIRUvkAbVrFf4pJatBRk7HrriMP1ddcml7qYbTZBO1MnP6mY9EA",
  "https://goupenguin.github.io/deepread-studio/ep02.html": "If5s2T/BE8UQbqshi7daWlXbqZOa7BYcEQf6qqr+AYJaAL4HQ75ODD6b7YBjotqeV93DewKsxAQ/+xw48ImFQJFN3KrcU1imjW+b88jxFskMb4PiZikN1urZ+7ZeXhtdC+o8zbIRUvkAT1rFf4rJatBRE7HrrsMP1dcMml7qQZTZBN1snP62Y9EA",
  "https://goupenguin.github.io/deepread-studio/ep03.html": "If4s2T/BM8UQbqMhi7dXWlXbqhOa7BbcEQf6qqr+AaJaAL4HQ74KDD6b7IBjosKWV93CPQKsxq1/+xz+0ImFQ5FN3IvcU1jmjW+b08BxFsmIr4Pi6KkN1UfZ+7aYPhtdK/o8zbIBUvkAb1rFf4pJatBZE7HrqmMP1dacml7qYbTZBM1snP62Y9EA",
  "https://goupenguin.github.io/deepread-studio/ep04.html": "If7rxT/BMEsQbo0Za7dZRiXbruJa7BQk8Qf6qqr+AfOdAIvQX/zy77CjPJ5bQUMZS6wFI3Nr3YYHGJKIcwe8OtCKwNsbTyleTOGjI95J9VmD8/Ik/HjKz22xGDiu/ZVkMqv70ePGTviAbtTFv6Txq1BKD9ErqHLPzdDkedLoghrhBJybgP7hf6CA",
  "https://goupenguin.github.io/deepread-studio/ep05.html": "If7s2T/BXnPQbpBMK7dTWlXbpKVC7BGxpQf6qqr+ARSBALd69SWODD6b86a4z3G74QajeQKswQeklqsbBlLpIaFN3D8HPu5KGbT2YNjxFt4bQjU++FJgZ06J+7SLE62GuBFRe5IRUvkAQOxGP7Ek6hBVE7HrpRXfvdQhLIbqQbTZBEuH8f7L1QoA",
  "https://goupenguin.github.io/deepread-studio/ep06.html": "If6s2T/BTnPQbpBMK7dWWlXbpKVC7BGxpQf6qqr+AQSBALd69SXODD6b0qa4z3k/4Qav8QKswA7klqvZZlLpYYFN3B8HPu4KO7T2UsFxFsaXwjUysFJgZm9J+7SLM62G2iFRe7IRUvkAYuxGP7Gk6hBVk7HrpfXfvdRxLIbqYZTZBHun8f7b1QoA",
  "https://goupenguin.github.io/deepread-studio/ep07.html": "If7s2T/BbnPQbphMK7dbWlXbpyVC7BFxpQf6qqr+ASSBALd69SWKDD6b06a4z2E34QautwKswqeklqsfRlLpYoFN3D4HPu5KO7T2csnxFsYTAjUyPtJgZcJJ+7RNU62G+jFRe7IBUvkAQuxGP7Ek6hBdk7HroVXfvdXhLIbqQbTZBGun8f7b1QoA",
  "https://goupenguin.github.io/deepread-studio/ep08.html": "If6s2T/BXnPQbpBMK7dTWlXbpSVC7BGxpQf6qqr+ATSBALd69SWKDD6bw664z2kz4QaqfQKsworklquZBlLpA5FN3D4XPu5OO7T2UdhxFsYfgjUzMjJgZ2bZ+7TNc62G2BFRe7MRUvkAYOxGP6Gk6hBR07HrpXXfvdUhLIbqQZTZBGuX8f7bxQoA",
  "https://goupenguin.github.io/deepread-studio/ep09.html": "If6rxT/BMEsQbo0Za7dZRiXbr2Ja7BQk8Qf6qqr+AdOdAIvQX/z277CjDJZbQVuRS6wMJ3Nr3gtHGJIKcwe8GOCKwNoLTylabuGjEt7J9UGHM/IpNhjKz0XhGDjonZVkUqv70cLGTviATtTFv7Rxq1BOz9ErqBLPzdHkedLogjrhBLyLgP7xb6CA",
  "https://goupenguin.github.io/deepread-studio/ep10.html": "If5s2T/BI8UQbqMhi7daWlXbqpOa7BZcEQf6qqr+AbJaAL4HQ75KLD6b/ZBjosOWV93GuQKsxqk/+xx68ImFY4FN3IvMU1iir2+b8MhxFtAA74PmagkN1U8J+7beXhtdaPo8zZMRUvkAb1rFf5NJatBRU/HrqmMP1dfcml7qYZTZBM1MnP6mY9EA",
  "https://goupenguin.github.io/deepread-studio/ep11.html": "If6s2T/BbnPQbpBMK7dXWlXbpKVC7BHxpQf6qqr+ASSBALdq9SWOLD6b0aa4z2Cz4Qan/wKswaaklqvZZlLpYIFN3B4XPu4OGbT2UMDxFsYfQjU7clJgZuIJ+7TLU62G+jFRe5MBUvkAYuxGP6ik6hBZU/Hro3XfvdUhLIbqQbTZBGuX8f7L1QoA",
  "https://goupenguin.github.io/deepread-studio/ep12.html": "If5s2T/BE8UQbqshi7dSWlXbqROa7BacEQf6qqr+AYJaAL4HQ75OLD6b3ZBjotMaV93LdwKsxQk/+xx+sImFIKFN3IrMU1iijW+b4tlxFsgIr4PqrIkN18PJ+7YYHhtdKto8zbMBUvkAbVrFf5NJatBZ0/HrriMP1dYcml7qYZTZBO1snP62Y9EA",
  "https://goupenguin.github.io/deepread-studio/ep13.html": "If4s2T/BM8UQbqMhi7dfWlXbqpOa7BZcEQf6qqr+AaJaAL4HQ74KLD6b3JBjossSV93KMQKsx6B/+xy4kImFI6FN3KvMU1jijW+bwtHxFsiMb4PqIgkN1G7J+7befhtdCso8zbMRUvkATVrFf5PJatBR0/HrqoMP1deMml7qQbTZBP1snP62Y9EA",
  "https://goupenguin.github.io/deepread-studio/ep14.html": "If7rxT/BMEsQbo0Za7dRRiXbrmJa7BSk8Qf6qqr+AfOdAIvQX/zyz7CjDI5bQUqdS6wNL3Nr3IsHGJLOMwe8WuCKwPsLTylaTOGjMs/J9ViHM/IsNtjKzkShGDjovZVkE5v70eLWTviATNTFv71xq1BCz5ErqJLPzdH0edLoohrhBKybgP7hf6CA",
  "https://goupenguin.github.io/deepread-studio/ep15.html": "If7s2T/BXnPQbpBMK7dbWlXbpCVC7BExpQf6qqr+ARSBALd69SWOLD6bw7a4z3g/4QardQKswAqklqtdRlLpQZFN3B8XPu5OGbT2cclxFt8fgjU2MvJgZmeZ+7TNU62GmSFRe5MBUvkAYuxGP6ik6hBd0/HrpfXfvdUxLIbqYbTZBHuH8f7L1QoA",
  "https://goupenguin.github.io/deepread-studio/ep16.html": "If6s2T/BTnPQbpBMK7deWlXbpCVC7BExpQf6qqr+AQSBALd69SXOLD6b4ra4z3C74Qan/QKswQPklqufJlLpAbFN3D8XPu4OO7T2Q9DxFseTAjU6evJgZ0ZZ+7TNc62G+xFRe7MBUvkAQOxGP6gk6hBdU/HrpRXfvdVhLIbqQZTZBEun8f7b1QoA",
  "https://goupenguin.github.io/deepread-studio/ep17.html": "If6rxT/BIEsQbo0Za7dURiXbrmJa7BSk8Qf6qqr+AeOdAIvQX/yyz7CjLY5bQUIZS6wBp3Nr3YJHGJIMUwe8GsCKwNsLTykabuGjANZJ9UALs/IgftjKz2VhGDjonZVkcav70cLWTviAbtTFv73xq1BCT5ErqHLPzdGkedLogjrhBJy7gP7xf6CA",
  "https://goupenguin.github.io/deepread-studio/ep18.html": "If4s2T/BM8UQbqshi7dbWlXbqBOa7BZcEQf6qqr+AYJaAL4XQ74KLD6b3ohjotuaV93CcQKsxiE/+xy68ImFY6FN3KrcU1imjW+bwMnxFtGAL4PmbkkN1k/J+7ZYXhtdS/o8zbIBUvkAb1rFf4NJatBZE/HrqCMP1ddcml7qYZTZBO1MnP62c9EA",
  "https://goupenguin.github.io/deepread-studio/ep19.html": "If7s2T/BfnPQbphMK7dWWlXbpiVC7BHxpQf6qqr+ARSBALd69SXOLD6b8r64z3i/4QajNwKswS6klqsZZlLpYKFN3D8HPu4KO7T2YMFxFsefgjU7dhJgZeLJ+7RNU62G2TFRe7IRUvkAYuxGP7ik6hBRE/HroTXfvdWhLIbqQbTZBEuX8f7bxQoA",
  "https://goupenguin.github.io/deepread-studio/ep20.html": "If5s2T/BI8UQbqMhi7dWWlXbqhOa7BYcEQf6qqr+AbJaAL4HQ74KDD6b/5hjosqeV93LsYKsx6l/+xz68ImFYaFN3IvMU1jirW+b4cBxFtEM74PqLGkN1M7Z+7acXhtdC9o8zbMRUvkAb1rFf4NIatBRk7HrrMMP1ddcml7qQZTZBM1MnP62Y9EA",
  "https://goupenguin.github.io/deepread-studio/ep21.html": "If6s2T/BbnPQbpBMK7dbWlXbpCVC7BGxpQf6qqr+ASSBALdq9SXODD6b0664z2m74Qaq94KswKbklqtZZlLpYqFN3B4XPu5OG7T2QcjxFscTQjU3NDJgZ2PZ+7SJU62GmRFRe7MBUvkAYuxGP7il6hBZk7HrpdXfvdWhLIbqYbTZBGuX8f7b1QoA",
  "https://goupenguin.github.io/deepread-studio/ep22.html": "If5s2T/BE8UQbqshi7deWlXbqZOa7BbcEQf6qqr+AYJaAL4HQ74ODD6b35hjotoSV93Gf4KsxAl/+xz+sImFIoFN3IrMU1jij2+b89FxFskEr4Pm6ukN1kIZ+7ZaHhtdSfo8zZMBUvkAbVrFf4NIatBZE7HrqIMP1dacml7qQZTZBO1snP6mY9EA",
  "https://goupenguin.github.io/deepread-studio/ep23.html": "If4s2T/BM8UQbqMhi7dTWlXbqhOa7BYcEQf6qqr+AaJaAL4HQ75KDD6b3phjosIaV93HOYKsxqA/+xw4kImFIYFN3KvMU1iij2+b09nxFsmAb4PmZGkN1e8Z+7acfhtdaeo8zZMRUvkATVrFf4PIatBRE7HrrCMP1dcMml7qYbTZBP1snP6mY9EA",
  "https://goupenguin.github.io/deepread-studio/ep24.html": "If7rxT/BMEsQbo0Za7ddRiXbruJa7BTk8Qf6qqr+AfOdAIvQX/yy77CjDoZbQUOVS6wAJ/Nr3YtHGJJOMwe8WMCKwPsLTykaTuGjI8fJ9VmLM/IgcLjKz8VxGDiqvZVkcLv70cLWTviATNTFv61wq1BCD9ErrjLPzdF0edLoghrhBKybgP7xf6CA",
  "https://goupenguin.github.io/deepread-studio/mizuhara/ep01.html": "Jf5jLoP8Ec+B0G63Lyy7dfOx9duqE5SuwVJRPQf6qqqv4BPgAQC+bi774Q+sAimanQLlzoAlCmgV+wS3b44vfqSC768yTzsHPdEyMkGFbraPKVcJta3tHQbTtj0pFKR9LW4+NlyGILjMqu9nqnED87vpLvqnRVwCSy2sgv/HUSlOPisgbhf7AEl+rGP5ZxCq8FYN1Rm6nYX/vdfrVLeuseS9GwQ+PHkf630+S4A=",
  "https://goupenguin.github.io/deepread-studio/mizuhara/ep02.html": "Jf5hLoP8EU+BkG6zbyi7ddGx9duqU5SuwUJRPQf6qqqv4BcgAQC+Ki774o9sAimS3QLlzqEVCmgX+gS3b44tfqSD76cyTzqL/dEysmeFbrcmOVcJtantHQbztj0pFqV9LW46NlyGI5hUqu93qvED82OrLvqn5FwCSy3Mgv/HUTlOPiswbhf7AGt+rGP5ZxCq8F7N1Rm6+YX/vdY7VLeuteS9GwQOPHkf630+S4A=",
  "https://goupenguin.github.io/deepread-studio/mizuhara/ep03.html": "Jf6WsvP8EzNiUG6dV8q7dYJ25duqIlOuwXLfBQf6qqqv4BB8cACLwzKPy4BU4aextzoGQZtEzXRg53Vwc7LM8Jxj71S8d9KEIaD1B2aZH3WtAbSHloHV/onI9/o1YakM6nJC9dK+wJgnJNeOJe1yNAKmMotnQuThxQ7GuhxISViJIlw9H9D/AGrwlEP7hJ6qEEHRpR660pmP/dADtzmumdxelQRv+2Vv7gz5V4A=",
  "https://goupenguin.github.io/deepread-studio/mizuhara/ep04.html": "Jf5KroP8EcOBkG6xTy67ddGx9duuU5SuwWBRPQf6qqqv4BegAQC+Ai774Y98AimS/wLlzqEFCmgV6wS3b84vfqSDzrcyTzoH/dEy6iuFbrciaVcJsa3tHQbztj0pFKV9LW56FFyGIohcqu9uKjED8ytLLvqmwFwCSyWMgv/HUzlOPisxbhf7AGt+rGP5dxCq8F5N1Rm6vYX/vddrVLeus+S9GwQePHkf6n0+S4A=",
  "https://goupenguin.github.io/deepread-studio/mizuhara/ep05.html": "Jf56LoP8EYeB0G6xTy67dfOx9duqU5SuwXNRPQf6qqqv4BfgAQC+LC774w58AimSmwLlzoMlCmgV6gS3b8otfqSB/qcyTyOPPdEyLu2FbrYnaVcJsYvtHQbQhj0pFLV9LW46NFyGI7jMqu9mIjED8zuBLvql6NwCSyWIgv/HUylOPisgbhf7AEl+rGP5dxCq8FZN1Rm60YX/vddrVLeuseS9GwQOPHkf630+S4A=",
  "https://goupenguin.github.io/deepread-studio/mizuhara/ep06.html": "Jf54LoP8EQeBkG61Dyq7ddGx9duqE5SuwWNRPQf6qqqv4BMgAQC+aC774I68Aima2wLlzqIVCmgX6wS3b8ovfqSA/q8yTyID/dEyrsuFbreOeVcJsY/tHQbwhj0pFrR9LW4+NFyGIJhUqu92IrED8+PDLvqlSdwCSyXogv/HUzlOPiswbhf7AGt+rGP5dxCq8F6N1Rm6tYX/vda7VLeuteS9GwQ+PHkf630+S4A=",
  "https://goupenguin.github.io/deepread-studio/mizuhara/ep07.html": "Jf5IroP8EUOB0G61Dyq7dfOx9duuE5SuwXBRPQf6qqqv4BNgAQC+Ri774g+8AimavwLlzoA1CmgX6gS3b84tfqSCzr8yTzuLPdEyag2FbraLeVcJsantHQbTtj0pFqR9LW5+FFyGIajEqu9+KrED8/MJLvqmYVwCSyXsgv/HUylOPishbhf7AEl+rGP5dxCq8FaN1Rm62YX/vda7VLeut+S9GwQuPHkf6n0+S4A=",
  "https://goupenguin.github.io/deepread-studio/mizuhara/ep08.html": "Jf6cMvP8EzdiEG6fN867dYJ2xduqIlOuwVLfBQf6qqqv4BT8cACL6TKPySSE4ae9lzoGQbtUzXRi9nVwc/bM8Jxhz9y8d8OEIaD1z8iZH3cswbSHnuXV/omrx/o1Y7kM6nIG9dK+wpivJNefKa1yNBaGMotnxzThxQLkuhxISkiJIlwtH9D/AEjwlEP7nJ6qEEkRpR66lJmP/dETtzmundxelQRP+2Vv7wz5V4A="
};
  const dialog = document.getElementById("readerShare");
  if (!dialog) return;
  const find = selector => dialog.querySelector(selector);
  const action = key => find('[data-share="' + key + '"]');
  const wechat = find("#shareWechat");
  const status = find("#shareStatus");
  const manual = find("#shareManual");
  const shorten = (s, n) => {
    const chars = Array.from(s);
    return chars.length > n ? chars.slice(0, n - 1).join("") + "…" : s;
  };
  let item;
  function urlFor(path) {
    // Stored notes originate in the current book. Do not pass along arbitrary
    // URLs, query strings, reader identifiers, or the current viewport hash.
    const name = String(path || "").replace(/^\.\//, "").split(/[?#]/)[0];
    const root = base + (second ? "mizuhara/" : "");
    const fallback = second ? "index.html" : "bookshelf.html";
    return root + (/^ep\d{2}\.html$/.test(name) && codes[root + name] ? name : fallback);
  }

  function drawCode(ctx, url, x, y, scale) {
    const data = atob(codes[url]);
    const side = data.charCodeAt(0);
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.fillRect(x, y, (side + 8) * scale, (side + 8) * scale);
    ctx.fillStyle = "#141414";
    for (let i = 0; i < side * side; i++) {
      if (data.charCodeAt(1 + (i >> 3)) & (128 >> (i % 8))) {
        ctx.fillRect(x + (i % side + 4) * scale, y + (Math.floor(i / side) + 4) * scale, scale, scale);
      }
    }
    ctx.restore();
  }

  function payload(quote, label, path) {
    const url = urlFor(path);
    const title = book + (label ? " " + label : "");
    const text = String(quote || "").trim();
    const full = (text ? "“" + text + "”\n" : "") + title;
    const short = (text ? "“" + shorten(text.replace(/\s+/g, " "), 76) + "”\n" : "") + shorten(title, 44);
    return {url, title, text, full, short, copy: text ? full + "\n" + url : url};
  }

  function open(quote, label, path) {
    item = payload(quote, label, path);
    find("#shareTitle").textContent = item.text ? "分享摘录" : "分享这一章";
    find("#shareSource").textContent = item.title;
    const excerpt = find("#shareQuote");
    excerpt.hidden = !item.text;
    excerpt.textContent = item.text;
    wechat.hidden = true;
    action("moments").setAttribute("aria-expanded", "false");
    action("copy").querySelector("span").textContent = item.text ? "复制摘录和链接" : "复制链接";
    manual.hidden = true;
    manual.value = "";
    status.textContent = "";
    action("x").href = "https://twitter.com/intent/tweet?" + new URLSearchParams({text:item.short, url:item.url});
    action("weibo").href = "https://service.weibo.com/share/share.php?" + new URLSearchParams({title:item.short, url:item.url});
    action("native").hidden = typeof navigator.share !== "function";
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  async function copy(data) {
    try {
      await navigator.clipboard.writeText(data.copy);
    } catch {
      if (data !== item) return;
      manual.hidden = false;
      manual.value = data.copy;
      manual.focus();
      manual.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch {}
      if (!ok) {
        status.textContent = "请长按或按 Ctrl/Cmd + C 复制选中的内容。";
        return;
      }
      manual.hidden = true;
      action("copy").focus();
    }
    if (data === item) status.textContent = data.text ? "已复制摘录和原文链接" : "已复制章节链接";
  }

  action("copy").addEventListener("click", () => copy(item));
  action("native").addEventListener("click", async () => {
    const data = item;
    try {
      await navigator.share({title: data.title, text: data.full, url: data.url});
    } catch (e) {
      if (e.name !== "AbortError" && data === item) status.textContent = "系统分享无法打开，可以复制链接。";
    }
  });
  action("moments").addEventListener("click", () => {
    wechat.hidden = !wechat.hidden;
    action("moments").setAttribute("aria-expanded", String(!wechat.hidden));
    if (wechat.hidden) return;
    const canvas = wechat.querySelector("canvas");
    const size = (atob(codes[item.url]).charCodeAt(0) + 8) * 6;
    canvas.width = canvas.height = size;
    drawCode(canvas.getContext("2d"), item.url, 0, 0, 6);
    const inWechat = /MicroMessenger/i.test(navigator.userAgent);
    const current = location.origin + location.pathname === item.url && !location.search && !location.hash;
    find("#shareHint").textContent = inWechat && current
      ? "点微信右上角的「···」，选择「分享到朋友圈」。"
      : "用微信扫一扫打开原文，点右上角的「···」，选择「分享到朋友圈」。";
    find("#shareHintExtra").textContent = item.text
      ? "想带上这段话？复制摘录和链接，粘贴到朋友圈。"
      : "也可以复制链接，在手机微信里打开。";
    wechat.scrollIntoView({block:"nearest"});
  });

  find("#shareClose").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  // Let the native Escape action close only this layer, preserving the card
  // or notebook that opened it. Never trigger the reader's own shortcuts.
  dialog.addEventListener("keydown", e => e.stopPropagation());
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    item = null;
    for (const key of ["x", "weibo"]) action(key).removeAttribute("href");
    manual.value = "";
    find("#shareQuote").textContent = "";
  });
  const end = document.getElementById("shareEpisode");
  if (end) end.addEventListener("click", () => open("", document.body.dataset.epLabel, document.body.dataset.epUrl));
  window.DeepReadShare = {book, open, urlFor, payload, drawCode};
})();
