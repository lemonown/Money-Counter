// লাখ-কোটি পদ্ধতিতে টাকা কথায়
const BN99 = ('শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ '
+ 'বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আটাশ ঊনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ ঊনচল্লিশ '
+ 'চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ ঊনপঞ্চাশ পঞ্চাশ একান্ন বায়ান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন ঊনষাট '
+ 'ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি ঊনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর ঊনআশি '
+ 'আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি আটাশি ঊননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই').split(' ');
const EN1 = ' One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' ');
const EN10 = '  Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ');
const en99 = n => n < 20 ? EN1[n] : EN10[Math.floor(n / 10)] + (n % 10 ? '-' + EN1[n % 10] : '');
function inWords(n, lang) {
  const bn = lang === 'bn';
  const units = bn ? ['কোটি', 'লক্ষ', 'হাজার', 'শত'] : ['Crore', 'Lakh', 'Thousand', 'Hundred'];
  const say = n => {
    const out = [];
    [10000000, 100000, 1000, 100].forEach((v, i) => {
      const q = Math.floor(n / v);
      if (q) { out.push(say(q), units[i]); n %= v; }
    });
    if (n) out.push(bn ? BN99[n] : en99(n));
    return out.join(' ');
  };
  const w = n ? say(n) : (bn ? 'শূন্য' : 'Zero');
  return bn ? w + ' টাকা মাত্র' : 'Taka ' + w + ' Only';
}
