import type { CategoryRowData } from "./BudgetTable";
import type { CategoryFormValues } from "./CategoryForm";
import type { CategoryTarget, Category } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import Modal from "./Modal";
import CategoryForm from "./CategoryForm";
import { useState } from "react";

// CategoryDialog.tsx has some higher level logic and dialog that goes in CategoryForm component
type Props = {
  isOpen: boolean;
  onClose: () => void;
  categoryRowData?: CategoryRowData; // present = edit, absent = create
};

function CategoryDialog({ isOpen, onClose, categoryRowData }: Props) {
  const [busy, setBusy] = useState(false);
  const categories = useBudgetStore((s) => s.categories);
  const categoryTargets = useBudgetStore((s) => s.categoryTargets);
  const addCategory = useBudgetStore((s) => s.addCategory);
  const addCategoryTarget = useBudgetStore((s) => s.addCategoryTarget);
  const updateCategory = useBudgetStore((s) => s.updateCategory);
  const updateCategoryTarget = useBudgetStore((s) => s.updateCategoryTarget);

  const handleSubmit = async (values: CategoryFormValues) => {
    if (busy) return;
    // exclude the category being edited, or renaming to the same name fails
    const duplicate = categories.some(
      (c) =>
        c.name === values.name && c.categoryID !== categoryRowData?.categoryID,
    );
    if (duplicate) {
      throw new Error("A category with that name already exists.");
    }

    setBusy(true);
    try {
    // If there is already a category in the table update
    if (categoryRowData) {
      const updatedCategory: Omit<Category, "budgetID"> = {
        categoryID: categoryRowData.categoryID,
        name: values.name,
        folderID: values.folder,
      };
      await updateCategory(updatedCategory);

      // get category's target and update it/create it (if it doesn't exist)
      const categoryTarget = categoryTargets.find(
        (c) => c.categoryID === updatedCategory.categoryID,
      );

      if (categoryTarget) {
        await updateCategoryTarget({
          categoryID: updatedCategory.categoryID,
          amount: values.target ? values.target : 0,
        });
      } else if (values.target !== undefined) {
        await addCategoryTarget({
          categoryID: updatedCategory.categoryID,
          amount: values.target,
        });
      }
    } else {
      // else create a new category
      const createdCategory = await addCategory({
        name: values.name,
        folderID: values.folder,
      });
      if (values.target !== undefined) {
        const createdCategoryTarget: CategoryTarget = {
          amount: Number(values.target),
          categoryID: createdCategory.categoryID,
        };
        try {
          await addCategoryTarget(createdCategoryTarget);
        } catch {
          throw new Error("The category was created, but its assignment failed. Edit the category to try again.");
        }
      }
    }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={() => { if (!busy) onClose(); }}>
      <CategoryForm
        key={categoryRowData?.categoryID ?? "new"}
        category={categoryRowData}
        onSubmit={handleSubmit}
        onCancel={onClose}
      />
    </Modal>
  );
}

export default CategoryDialog;
