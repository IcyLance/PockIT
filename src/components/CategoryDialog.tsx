import type { CategoryRowData } from "./BudgetTable";
import type { CategoryFormValues } from "./CategoryForm";
import type { CategoryTarget, Category } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import Modal from "./Modal";
import CategoryForm from "./CategoryForm";

// CategoryDialog.tsx has some higher level logic and dialog that goes in CategoryForm component
type Props = {
  isOpen: boolean;
  onClose: () => void;
  categoryRowData?: CategoryRowData; // present = edit, absent = create
};

function CategoryDialog({ isOpen, onClose, categoryRowData }: Props) {
  const categories = useBudgetStore((s) => s.categories);
  const categoryTargets = useBudgetStore((s) => s.categoryTargets);
  const addCategory = useBudgetStore((s) => s.addCategory);
  const addCategoryTarget = useBudgetStore((s) => s.addCategoryTarget);
  const updateCategory = useBudgetStore((s) => s.updateCategory);
  const updateCategoryTarget = useBudgetStore((s) => s.updateCategoryTarget);

  const handleSubmit = async (values: CategoryFormValues) => {
    // exclude the category being edited, or renaming to the same name fails
    const duplicate = categories.some(
      (c) =>
        c.name === values.name && c.categoryID !== categoryRowData?.categoryID,
    );
    if (duplicate) {
      alert("A category with that name already exists");
      return;
    }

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
      } else {
        addCategoryTarget({
          categoryID: updatedCategory.categoryID,
          amount: values.target ? values.target : 0,
        });
      }
    } else {
      // else create a new category
      const createdCategory = await addCategory({
        name: values.name,
        folderID: values.folder,
      });
      if (values.target) {
        const createdCategoryTarget: CategoryTarget = {
          amount: Number(values.target),
          categoryID: createdCategory.categoryID,
        };
        addCategoryTarget(createdCategoryTarget);
      }
    }
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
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
