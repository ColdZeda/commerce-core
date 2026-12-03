const lightbox = document.getElementById('lightbox');
for (const link of document.querySelectorAll('[data-photo]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || typeof lightbox.showModal !== 'function') return;
    event.preventDefault();
    const figure = link.closest('figure');
    const fullPhoto = document.getElementById('full-photo');
    fullPhoto.src = link.href;
    fullPhoto.alt = figure?.querySelector('img')?.alt || '工作台中的政策原文';
    document.getElementById('photo-label').textContent = figure?.querySelector('strong')?.textContent || '引用原文';
    lightbox.showModal();
    lightbox.querySelector('.modal-image').scrollTo(0, 0);
  });
}
document.getElementById('close-photo').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close();
});

const orderStates = {
  ready: {label:'待下单', actions:['place'], held:0, returned:0, hint:'先提交订单，再选择支付、取消或超时关单。'},
  pending: {label:'待支付', actions:['repeat','pay','cancel','expire'], held:1, returned:0, hint:'已扣减 1 件。可重放下单请求，或选择支付、取消、模拟 15 分钟超时。'},
  paid: {label:'已支付', actions:['repeat','refund'], held:1, returned:0, hint:'可重放模拟支付请求，或申请整单退款。'},
  cancelled: {label:'已取消', actions:['repeat'], held:0, returned:1, hint:'订单已取消。重放取消请求，观察库存是否再次增加。'},
  expired: {label:'已关闭', actions:[], held:0, returned:1, hint:'待支付订单超时关闭。重新开始可以查看另一条路径。'},
  refunded: {label:'已退款', actions:['repeat'], held:0, returned:1, hint:'试着再退一次，核对账面库存与累计回补数量。'}
};
const transitions = {
  place: ['pending','生成一张订单，账面库存从 3 件降至 2 件。'],
  pay: ['paid','模拟支付成功。商品在下单时已被占用，支付不会再次扣库。'],
  cancel: ['cancelled','取消待支付订单，释放占用的 1 件商品。'],
  expire: ['expired','模拟订单超过支付期限，关单并回补 1 件。'],
  refund: ['refunded','整单退款完成，回补 1 件，账面库存恢复为 3 件。']
};
const repeats = {
  pending:['重放下单','同一用户与 client_token 命中原订单，库存保持 2 件。'],
  paid:['重放支付','订单已经支付，重复操作未造成第二次扣库。'],
  cancelled:['重放取消','返回已取消的原订单，库存保持 3 件。'],
  refunded:['再次退款','409 · 订单已经退过款。库存仍为 3 件，累计回补仍为 1 件。']
};
let state = 'ready';
function renderOrder(message) {
  const current = orderStates[state];
  const stock = 3 - current.held;
  document.getElementById('order-state').textContent = current.label;
  document.getElementById('action-hint').textContent = current.hint;
  document.getElementById('stock').textContent = stock;
  document.getElementById('held').textContent = current.held;
  document.getElementById('back').textContent = current.returned;
  document.getElementById('event').textContent = message;
  document.getElementById('equation').textContent = `初始 3 − 占用 ${current.held} = 账面 ${stock}`;
  for (const button of document.querySelectorAll('.buttons button')) {
    button.disabled = !current.actions.includes(button.dataset.action);
    if (button.dataset.action === 'repeat') button.textContent = repeats[state]?.[0] || '重复提交';
  }
}
for (const button of document.querySelectorAll('[data-action]')) {
  button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'reset') { state = 'ready'; renderOrder('等待第一笔订单。'); return; }
    if (!orderStates[state].actions.includes(action)) return;
    if (action === 'repeat') { renderOrder(repeats[state][1]); return; }
    const [next, message] = transitions[action];
    state = next;
    renderOrder(message);
  });
}
renderOrder('等待第一笔订单。');
