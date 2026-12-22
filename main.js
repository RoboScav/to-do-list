const STORAGE_KEY = "neon-tasks-v1";

    const icons = {
      "Offen": "./images/gelb-fragezeichen-status-unbekannt.png",
      "In Bearbeitung": "./images/cogwheel-blau-in-bearbeitung.png",
      "Wartet": "./images/ausrufezeichen-schwarz.png",
      "Abgeschlossen": "./images/gut-zeichen.png"
    };

    const initialData = {
      categories: [{ id: crypto.randomUUID(), name: "Allgemein" }],
      tasks: []
    };

    let data;
    try {
      data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || initialData;
    } catch {
      data = initialData;
    }

    const categoryForm = document.querySelector("#category-form");
    const taskForm = document.querySelector("#task-form");
    const categoryInput = document.querySelector("#category-name");
    const taskTitle = document.querySelector("#task-title");
    const taskCategory = document.querySelector("#task-category");
    const taskDeadline = document.querySelector("#task-deadline");
    const taskChecklist = document.querySelector("#task-checklist");
    const categoriesEl = document.querySelector("#categories");

    function save() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      render();
    }

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      })[char]);
    }

    function render() {
      taskCategory.innerHTML = data.categories.length
        ? data.categories.map(category =>
            `<option value="${category.id}">${escapeHtml(category.name)}</option>`
          ).join("")
        : `<option value="">Erstelle zuerst eine Kategorie</option>`;

      categoriesEl.innerHTML = "";

      if (!data.categories.length) {
        categoriesEl.innerHTML = '<p class="empty">Erstelle eine Kategorie, um Aufträge hinzuzufügen.</p>';
        return;
      }

      for (const category of data.categories) {
        const tasks = data.tasks.filter(task => task.categoryId === category.id);
        const section = document.createElement("section");
        section.className = "category";
        section.innerHTML = `
          <div class="category-heading">
            <h2>${escapeHtml(category.name)} <span class="task-meta">(${tasks.length})</span></h2>
            <button class="danger small" data-delete-category="${category.id}">Kategorie löschen</button>
          </div>
          <div class="task-list">
            ${tasks.length ? tasks.map(renderTask).join("") : '<p class="empty">Noch keine Aufträge in dieser Kategorie.</p>'}
          </div>`;
        categoriesEl.appendChild(section);
      }
    }

    function renderTask(task) {
      const status = task.done ? "Abgeschlossen" : task.status;
      const iconPath = icons[status] || "./images/rot-kreuz-zeichen.png";
      const deadline = task.deadline
        ? new Date(task.deadline + "T00:00:00").toLocaleDateString("de-DE")
        : "Keine Deadline";
      const overdue = task.deadline && !task.done &&
        new Date(task.deadline + "T23:59:59") < new Date();

      const checklist = task.checklist?.length
        ? `<div class="checklist">${task.checklist.map((item, index) => `
            <div class="check-item ${item.checked ? "checked" : ""}">
              <input type="checkbox" id="check-${task.id}-${index}"
                data-task-id="${task.id}" data-check-index="${index}"
                ${item.checked ? "checked" : ""}>
              <label for="check-${task.id}-${index}">${escapeHtml(item.text)}</label>
            </div>`).join("")}</div>`
        : "";

      return `
        <article class="task-card">
          <div class="task-top">
            <div>
              <h3 class="task-title ${task.done ? "done" : ""}">
                <img class="status-icon" src="${iconPath}" alt="" onerror="this.style.display='none'">
                ${escapeHtml(task.title)}
              </h3>
              <div class="task-meta ${overdue ? "overdue" : ""}">
                Deadline: ${deadline}${overdue ? " · Überfällig" : ""}
              </div>
              ${task.done ? '<div class="completed-label">Auftrag abgeschlossen</div>' : ""}
            </div>
            <div class="task-actions">
              ${task.done
                ? `<button class="secondary small" data-reopen="${task.id}">Wieder öffnen</button>`
                : `<select class="status-control" aria-label="Status ändern" data-status="${task.id}">
                    ${["Offen", "In Bearbeitung", "Wartet"].map(option =>
                      `<option ${task.status === option ? "selected" : ""}>${option}</option>`
                    ).join("")}
                  </select>
                  <button class="small" data-complete="${task.id}">Abschließen</button>`
              }
              <button class="danger small" data-delete-task="${task.id}" aria-label="Auftrag löschen">Löschen</button>
            </div>
          </div>
          ${checklist}
        </article>`;
    }

    categoryForm.addEventListener("submit", event => {
      event.preventDefault();
      const name = categoryInput.value.trim();
      if (!name) return;

      data.categories.push({ id: crypto.randomUUID(), name });
      categoryInput.value = "";
      save();
    });

    taskForm.addEventListener("submit", event => {
      event.preventDefault();
      if (!data.categories.length) return;

      const checklist = taskChecklist.value
        .split("\n")
        .map(text => text.trim())
        .filter(Boolean)
        .map(text => ({ text, checked: false }));

      data.tasks.push({
        id: crypto.randomUUID(),
        title: taskTitle.value.trim(),
        categoryId: taskCategory.value,
        deadline: taskDeadline.value,
        checklist,
        status: "Offen",
        done: false
      });

      taskForm.reset();
      save();
    });

    categoriesEl.addEventListener("change", event => {
      const taskId = event.target.dataset.status;
      if (taskId) {
        const task = data.tasks.find(item => item.id === taskId);
        if (task) task.status = event.target.value;
        save();
      }

      const checkIndex = event.target.dataset.checkIndex;
      const checkTaskId = event.target.dataset.taskId;
      if (checkTaskId && checkIndex !== undefined) {
        const task = data.tasks.find(item => item.id === checkTaskId);
        if (task?.checklist[checkIndex]) {
          task.checklist[checkIndex].checked = event.target.checked;
          save();
        }
      }
    });

    categoriesEl.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;

      if (button.dataset.complete) {
        const task = data.tasks.find(item => item.id === button.dataset.complete);
        if (task) {
          task.done = true;
          task.status = "Abgeschlossen";
          save();
        }
      }

      if (button.dataset.reopen) {
        const task = data.tasks.find(item => item.id === button.dataset.reopen);
        if (task) {
          task.done = false;
          task.status = "Offen";
          save();
        }
      }

      if (button.dataset.deleteTask) {
        data.tasks = data.tasks.filter(item => item.id !== button.dataset.deleteTask);
        save();
      }

      if (button.dataset.deleteCategory) {
        const categoryId = button.dataset.deleteCategory;
        const category = data.categories.find(item => item.id === categoryId);
        if (category && confirm(`Kategorie „${category.name}“ und alle zugehörigen Aufträge löschen?`)) {
          data.categories = data.categories.filter(item => item.id !== categoryId);
          data.tasks = data.tasks.filter(item => item.categoryId !== categoryId);
          save();
        }
      }
    });

    render();