import os
import json
import numpy as np
import torch
import matplotlib.pyplot as plt
import seaborn as sns
from datasets import load_dataset
from transformers import AutoTokenizer, AutoModelForSequenceClassification, Trainer, TrainingArguments
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix

def main():
    print("CUDA available:", torch.cuda.is_available())
    if torch.cuda.is_available():
        print("GPU Name:", torch.cuda.get_device_name(0))

    os.makedirs("models/emotion_roberta", exist_ok=True)
    
    # Load dataset
    print("Loading go_emotions dataset...")
    raw_datasets = load_dataset("go_emotions")
    
    # Class map from go_emotions to 5 targets
    # Targets: 0: Angry, 1: Frustrated, 2: Confused, 3: Neutral, 4: Positive
    target_names = ["Angry", "Frustrated", "Confused", "Neutral", "Positive"]
    
    go_emotions_mapping = {
        0: 4,  # admiration -> Positive
        1: 4,  # amusement -> Positive
        2: 0,  # anger -> Angry
        3: 0,  # annoyance -> Angry
        4: 4,  # approval -> Positive
        5: 4,  # caring -> Positive
        6: 2,  # confusion -> Confused
        7: 2,  # curiosity -> Confused
        8: 4,  # desire -> Positive
        9: 1,  # disappointment -> Frustrated
        10: 0, # disapproval -> Angry
        11: 0, # disgust -> Angry
        12: 1, # embarrassment -> Frustrated
        13: 4, # excitement -> Positive
        14: 1, # fear -> Frustrated
        15: 4, # gratitude -> Positive
        16: 1, # grief -> Frustrated
        17: 4, # joy -> Positive
        18: 4, # love -> Positive
        19: 1, # nervousness -> Frustrated
        20: 4, # optimism -> Positive
        21: 4, # pride -> Positive
        22: 2, # realization -> Confused
        23: 4, # relief -> Positive
        24: 1, # remorse -> Frustrated
        25: 1, # sadness -> Frustrated
        26: 2, # surprise -> Confused
        27: 3  # neutral -> Neutral
    }
    
    priority_order = [0, 1, 2, 4, 3] # Angry, Frustrated, Confused, Positive, Neutral
    
    def map_labels(example):
        mapped_labels = [go_emotions_mapping[l] for l in example['labels'] if l in go_emotions_mapping]
        if not mapped_labels:
            example['label'] = 3 # default to neutral
            return example
        
        # Pick the highest priority label if multi-labeled
        for p in priority_order:
            if p in mapped_labels:
                example['label'] = p
                break
        else:
            example['label'] = mapped_labels[0]
        return example

    print("Mapping labels...")
    mapped_datasets = raw_datasets.map(map_labels)
    
    # Load tokenizer
    print("Loading tokenizer...")
    tokenizer = AutoTokenizer.from_pretrained("roberta-base")
    
    def tokenize_function(examples):
        return tokenizer(examples["text"], padding="max_length", truncation=True, max_length=256)
    
    print("Tokenizing datasets...")
    tokenized_datasets = mapped_datasets.map(tokenize_function, batched=True, remove_columns=["text", "labels", "id"])
    
    # Select subset for faster training if needed (uncomment for demo speedup, but let's train properly)
    # We will use 10000 samples for training and 2000 for validation to keep it fast but accurate
    train_dataset = tokenized_datasets["train"].shuffle(seed=42).select(range(15000))
    val_dataset = tokenized_datasets["validation"].shuffle(seed=42).select(range(2000))
    test_dataset = tokenized_datasets["test"]
    
    # Load model
    print("Loading model...")
    model = AutoModelForSequenceClassification.from_pretrained("roberta-base", num_labels=5)
    
    def compute_metrics(pred):
        labels = pred.label_ids
        preds = pred.predictions.argmax(-1)
        precision, recall, f1, _ = precision_recall_fscore_support(labels, preds, average='weighted')
        acc = accuracy_score(labels, preds)
        
        # Calculate per-class metrics
        class_prec, class_rec, class_f1, _ = precision_recall_fscore_support(labels, preds, average=None, labels=[0,1,2,3,4])
        
        metrics = {
            'accuracy': acc,
            'f1': f1,
            'precision': precision,
            'recall': recall
        }
        
        for idx, name in enumerate(target_names):
            metrics[f'class_{name}_f1'] = class_f1[idx]
            metrics[f'class_{name}_precision'] = class_prec[idx]
            metrics[f'class_{name}_recall'] = class_rec[idx]
            
        return metrics

    print("Setting training arguments...")
    training_args = TrainingArguments(
        output_dir="./results",
        learning_rate=2e-5,
        per_device_train_batch_size=16,
        per_device_eval_batch_size=16,
        num_train_epochs=4,
        warmup_ratio=0.1,
        weight_decay=0.01,
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="f1",
        logging_dir="./logs",
        logging_steps=100,
        fp16=True,
        report_to="none"
    )
    
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=val_dataset,
        compute_metrics=compute_metrics,
    )
    
    print("Starting training...")
    trainer.train()
    
    print("Evaluating model...")
    eval_results = trainer.evaluate(test_dataset)
    print("Evaluation results:", json.dumps(eval_results, indent=2))
    
    # Save the model
    print("Saving fine-tuned model...")
    model.save_pretrained("models/emotion_roberta")
    tokenizer.save_pretrained("models/emotion_roberta")
    
    # Save metrics JSON
    with open("models/emotion_roberta/metrics.json", "w") as f:
        json.dump(eval_results, f, indent=2)
        
    # Generate Confusion Matrix
    print("Generating confusion matrix...")
    preds = trainer.predict(test_dataset)
    pred_labels = preds.predictions.argmax(-1)
    true_labels = test_dataset["label"]
    
    cm = confusion_matrix(true_labels, pred_labels)
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", xticklabels=target_names, yticklabels=target_names)
    plt.title("Emotion Classifier Confusion Matrix")
    plt.ylabel("True Label")
    plt.xlabel("Predicted Label")
    plt.tight_layout()
    plt.savefig("models/emotion_roberta/confusion_matrix.png")
    plt.close()
    
    print("Finished training and evaluation!")

if __name__ == "__main__":
    main()
