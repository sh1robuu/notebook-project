import { useState } from "react";
import type { Room } from "../../../modules/classroom/api.ts";
import type { TeacherTask } from "../../../modules/classroom/participation-types.ts";
import type { ClassroomData, ClassroomDataCommand, ClassroomPrivacy } from "../../../modules/classroom/data-controls-types.ts";
import { StudyNotice, teacherPath, useStudy } from "./controls.tsx";

type DataSettings = ClassroomData;
type DataCommand = ClassroomDataCommand;
type Privacy = ClassroomPrivacy;
const unwrap = (value: unknown) => ({ view: (value as { data: DataSettings }).data });
const states = { active: "Đang sử dụng", ended: "Đã kết thúc", deleting: "Đang dọn dữ liệu", deleted: "Đã xóa" };

export default function DataControls({ room, tasks, csrfToken, onDenied }: {
  room: Room; tasks: TeacherTask[]; csrfToken: string; onDenied: () => void;
}) {
  const state = useStudy<DataSettings, DataCommand>({ path: teacherPath(room.id, "data"), key: `s12:data:${room.id}`, revision: room.revision, csrfToken, onDenied, unwrap });
  const data = state.view;
  return <section className="study-panel" aria-label="Dữ liệu lớp">
    <h3>Dữ liệu lớp</h3>
    <StudyNotice state={state} />
    {data && <>
      <p><strong>{states[data.state]}</strong> · Giữ dữ liệu lớp đã lưu trữ trong {data.retentionDays} ngày theo chính sách hiện tại.</p>
      <PrivacyForm key={`${room.id}:${data.revision}`} data={data} tasks={tasks} busy={state.action.busy} send={state.action.act} />
      <Deletion data={data} room={room} busy={state.action.busy} send={state.action.act} />
    </>}
  </section>;
}

function PrivacyForm({ data, tasks, busy, send }: { data: DataSettings; tasks: TeacherTask[]; busy: boolean; send: (value: DataCommand) => void }) {
  const [privacy, setPrivacy] = useState(data.privacy);
  const [sourceTaskIds, setSourceTaskIds] = useState(data.sourceTaskIds);
  return <form className="study-form" onSubmit={(event) => {
    event.preventDefault();
    send({ type: "settings", expectedRevision: data.revision, privacy, sourceTaskIds });
  }}>
    <fieldset disabled={busy || data.state !== "active"}>
      <legend>Hiển thị và nguồn bài làm</legend>
      <label>Tên hiển thị khi chia sẻ
        <select value={privacy} onChange={(event) => setPrivacy(event.target.value as Privacy)}>
          <option value="full">Tên đầy đủ trong lớp</option><option value="short">Tên ngắn</option>
          <option value="group">Tên nhóm</option><option value="alias">Mã học sinh</option>
        </select>
      </label>
      <p className="classroom-muted">Tên rút gọn không đổi quyền truy cập và không ẩn danh toàn bộ nội dung bài làm.</p>
      {tasks.length ? <div className="study-flow">Yêu cầu ghi nguồn cho bài tập:</div> : <p>Chưa có bài tập để đặt yêu cầu nguồn.</p>}
      {tasks.map((task) => <label className="study-choice" key={task.id}>
        <input type="checkbox" checked={sourceTaskIds.includes(task.id)} onChange={(event) => setSourceTaskIds((ids) => event.target.checked ? [...ids, task.id] : ids.filter((id) => id !== task.id))} />
        {task.title}
      </label>)}
      <div className="study-flow"><button type="submit" className="classroom-primary">Lưu quyền hiển thị</button></div>
    </fieldset>
  </form>;
}

function Deletion({ data, room, busy, send }: { data: DataSettings; room: Room; busy: boolean; send: (value: DataCommand) => void }) {
  const [confirm, setConfirm] = useState("");
  return <details className="study-block">
    <summary>Kết thúc và xóa phòng</summary>
    <p>Kết thúc phòng trong phần điều khiển lớp để dừng phiên tham gia. Nếu cần giữ bảng điểm, hãy tải XLSX ở mục Chấm &amp; nhận xét trước khi xóa.</p>
    <p>Khi xác nhận xóa, quyền vào phòng bị thu hồi ngay. Tệp ảnh và dữ liệu trên máy chủ được dọn theo hàng đợi; bản sao lưu và dữ liệu đã gửi tới nhà cung cấp AI có thể còn theo chính sách riêng.</p>
    {data.cleanup !== "none" && <p role="status">{data.cleanup === "complete" ? "Đã dọn dữ liệu." : "Đang chờ dọn dữ liệu."}</p>}
    {data.state === "ended" && <form className="study-form" onSubmit={(event) => { event.preventDefault(); if (confirm === room.title) send({ type: "delete", confirmTitle: confirm }); }}>
      <label>Nhập đúng tên phòng để xác nhận
        <input value={confirm} onChange={(event) => setConfirm(event.target.value)} required />
      </label>
      <div className="study-flow"><button type="submit" className="classroom-danger" disabled={busy || confirm !== room.title}>Yêu cầu xóa phòng</button></div>
    </form>}
  </details>;
}
