export function renderCreateInboundPlanPage(): string {
  return `
<section>
  <h1>Tạo kế hoạch nhập hàng</h1>
  <form>
    <label>Ngày nhập dự kiến <input name="expectedInboundDate" type="date" /></label>
    <label>Nhà cung cấp <input name="supplierId" type="text" /></label>
    <label>Ghi chú <textarea name="note"></textarea></label>

    <h2>Danh sách hàng hóa (tối thiểu 5)</h2>
    <div>
      <input name="itemId-1" type="text" placeholder="Mã hàng 1" />
      <input name="quantity-1" type="number" min="1" />
    </div>
    <div>
      <input name="itemId-2" type="text" placeholder="Mã hàng 2" />
      <input name="quantity-2" type="number" min="1" />
    </div>
    <div>
      <input name="itemId-3" type="text" placeholder="Mã hàng 3" />
      <input name="quantity-3" type="number" min="1" />
    </div>
    <div>
      <input name="itemId-4" type="text" placeholder="Mã hàng 4" />
      <input name="quantity-4" type="number" min="1" />
    </div>
    <div>
      <input name="itemId-5" type="text" placeholder="Mã hàng 5" />
      <input name="quantity-5" type="number" min="1" />
    </div>

    <button type="submit">Lưu kế hoạch</button>
    <button type="button">Hủy</button>
  </form>
</section>`.trim();
}
